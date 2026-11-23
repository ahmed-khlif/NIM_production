import { describe, expect, it, vi } from "vitest";
import type { RealtimeEvent } from "@nim/types";
import type { AuthContext } from "../src/auth/auth.types";
import { RealtimeGateway } from "../src/realtime/realtime.gateway";

const context = (id: string, role: AuthContext["user"]["role"]) =>
  ({ user: { id, role } } as AuthContext);

function makeClient(token: string) {
  return {
    data: { sessionToken: token },
    emit: vi.fn(),
    disconnect: vi.fn(),
  };
}

async function flushRealtime(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

describe("RealtimeGateway authorization", () => {
  it("does not broadcast protected events to operators unless targeted", async () => {
    const admin = makeClient("admin-token");
    const operator = makeClient("operator-token");
    const auth = {
      validateSession: vi.fn(async (token: string) =>
        token === "admin-token" ? context("admin-1", "ADMIN") : context("operator-1", "OPERATOR"),
      ),
    };
    const gateway = new RealtimeGateway({} as never, auth as never);
    Reflect.set(gateway, "server", { sockets: { sockets: new Map([ ["admin", admin], ["operator", operator] ]) } });
    const broadcast = (Reflect.get(gateway, "broadcast") as (event: RealtimeEvent) => void).bind(gateway);

    broadcast({ type: "piece.updated", entityType: "PIECE", entityId: "piece-1", occurredAt: "now" });
    await flushRealtime();
    expect(admin.emit).toHaveBeenCalledWith("realtime:event", expect.anything());
    expect(operator.emit).not.toHaveBeenCalled();

    broadcast({
      type: "operator.assigned",
      entityType: "MACHINE_SESSION",
      entityId: "session-1",
      recipientUserIds: ["operator-1"],
      occurredAt: "now",
    });
    await flushRealtime();
    expect(operator.emit).toHaveBeenCalledWith("realtime:event", expect.anything());
  });

  it("revalidates sessions before delivery and disconnects revoked clients", async () => {
    const revoked = makeClient("revoked-token");
    const auth = { validateSession: vi.fn().mockResolvedValue(null) };
    const gateway = new RealtimeGateway({} as never, auth as never);
    Reflect.set(gateway, "server", { sockets: { sockets: new Map([["revoked", revoked]]) } });
    const broadcast = (Reflect.get(gateway, "broadcast") as (event: RealtimeEvent) => void).bind(gateway);

    broadcast({ type: "production.updated", entityType: "PRODUCTION_RUN", entityId: "run-1", occurredAt: "now" });
    await flushRealtime();
    expect(auth.validateSession).toHaveBeenCalledWith("revoked-token");
    expect(revoked.disconnect).toHaveBeenCalledWith(true);
    expect(revoked.emit).not.toHaveBeenCalled();
  });
});
