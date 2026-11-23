import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

function loadPolicy() {
  const self = {
    location: { origin: "http://localhost:3000" },
    addEventListener: () => undefined,
    __NIM_SERVICE_WORKER_POLICY__: undefined as
      | { isPublicShellRequest: (request: unknown) => boolean }
      | undefined,
  };
  const filename = resolve(dirname(fileURLToPath(import.meta.url)), "../public/sw.js");
  vm.runInNewContext(readFileSync(filename, "utf8"), { self, Set, URL, Response: class {} });
  return self.__NIM_SERVICE_WORKER_POLICY__!.isPublicShellRequest;
}

describe("service worker cache policy", () => {
  it("allows only public shell assets", () => {
    const isPublicShellRequest = loadPolicy();
    expect(
      isPublicShellRequest({
        method: "GET",
        url: "http://localhost:3000/_next/static/chunks/app.js",
        mode: "no-cors",
        destination: "script",
      }),
    ).toBe(true);
    expect(
      isPublicShellRequest({
        method: "GET",
        url: "http://localhost:3000/auth/me",
        mode: "cors",
        destination: "",
      }),
    ).toBe(false);
    expect(
      isPublicShellRequest({
        method: "GET",
        url: "http://localhost:3000/offers/offer-1",
        mode: "navigate",
        destination: "document",
      }),
    ).toBe(false);
    expect(
      isPublicShellRequest({
        method: "POST",
        url: "http://localhost:3000/assets/logo.svg",
        mode: "cors",
        destination: "image",
      }),
    ).toBe(false);
  });
});
