import type {
  AvailableProfile,
  MaterialProfileCatalogItem,
  CuttingPlanBarProposal,
  CuttingPlanStatus,
  CuttingBarStatus,
  FaconnagePreparation,
  AuthenticatedUser,
  AssignablePieceUnit,
  ManagedAssignment,
  ManagedBarAssignment,
  ManagedCuttingBar,
  ManagedMachine,
  MachineDetail,
  ManagedPiece,
  PieceDetail,
  PieceImage,
  PieceImportPreview,
  PieceImportResult,
  ManagedProductionOperation,
  ManagedQualityControl,
  ManagedQualityPendingUnit,
  QualityControlImage,
  QualityDefectCategory,
  QualityDisposition,
  ManagedNotification,
  ManagedNotificationsPage,
  DashboardOverview,
  HistoryPage,
  ManagedUser,
  MachineStatus,
  PiecePriority,
  ProductionQueueItem,
  UserRole,
  UserSettings,
  OperatorIdentity,
  MachineSessionSummary,
  ProductionMonitorBar,
  ProductionNonConformity,
  ProductionNonConformityReason,
  TabletMachineOption,
  TabletProductionRun,
  ManagedScheduleEvent,
  ScheduleBatchPreview,
  ScheduleOfferDay,
  ScheduleBatchWrite,
  ScheduleBoard,
  ScheduleEventType,
} from "@nim/types";

export type OfferStatus = "DRAFT" | "READY" | "IN_PRODUCTION" | "COMPLETED" | "ARCHIVED";

export function getMaterialProfilesRequest(
  options: { search?: string; includeInactive?: boolean } = {},
): Promise<{
  profiles: MaterialProfileCatalogItem[];
  total: number;
}> {
  const params = new URLSearchParams();
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.includeInactive) params.set("includeInactive", "true");
  return request(`/material-profiles${params.size ? `?${params}` : ""}`);
}

export function createMaterialProfileRequest(input: {
  profile: string;
  aliases?: string[];
  kgPerMeter: number;
  kerfMm?: number;
  rawLengthsMm: number[];
}): Promise<{ profile: MaterialProfileCatalogItem }> {
  return request("/material-profiles", { method: "POST", body: JSON.stringify(input) });
}

export type MaterialProfileImportRow = {
  row: number;
  profile: string;
  aliases?: string[];
  kgPerMeter: number;
  kerfMm: number;
  kerfProvided?: boolean;
  rawLengthsMm: number[];
  errors: string[];
  existing?: {
    profile: string;
    aliases: string[];
    kgPerMeter: number;
    rawLengthsMm: number[];
    isActive: boolean;
  };
};
export function previewMaterialProfileImportRequest(
  filename: string,
  dataBase64: string,
): Promise<{
  preview: { items: MaterialProfileImportRow[]; total: number; valid: number; invalid: number };
}> {
  return request("/material-profiles/import/preview", {
    method: "POST",
    body: JSON.stringify({ filename, dataBase64 }),
  });
}
export function importMaterialProfilesRequest(
  items: Array<
    Pick<MaterialProfileImportRow, "profile" | "aliases" | "kgPerMeter" | "kerfMm" | "kerfProvided" | "rawLengthsMm">
  >,
  updateExisting: boolean,
): Promise<{ created: number; updated: number; skipped: number; total: number }> {
  return request("/material-profiles/import", {
    method: "POST",
    body: JSON.stringify({ items, updateExisting }),
  });
}
export async function exportMaterialProfilesRequest(): Promise<Blob> {
  const response = await fetch(`${API_URL}/material-profiles/export`, { credentials: "include" });
  if (!response.ok)
    throw new ApiError(response.status, "EXPORT_FAILED", "Impossible d’exporter le catalogue.");
  return response.blob();
}

export function updateMaterialProfileRequest(
  id: string,
  input: {
    profile: string;
    aliases: string[];
    kgPerMeter: number;
    rawLengthsMm: number[];
    isActive: boolean;
  },
): Promise<{ profile: MaterialProfileCatalogItem }> {
  return request(`/material-profiles/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export type OfferPlanSummary = {
  id: string;
  reference: string;
  status: CuttingPlanStatus;
  validatedBarCount?: number;
  remainingBarCount?: number;
  totalBars: number;
  totalWasteMm: number;
  utilizationRate: number;
  createdAt: string;
};

export type ManagedOffer = {
  id: string;
  reference: string;
  revision: string;
  name: string;
  clientName: string | null;
  clientId: string | null;
  site: string | null;
  description: string | null;
  status: OfferStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  pieceRows: number;
  totalUnits: number;
  manufacturedUnits: number;
  profileCount: number;
  progressRate: number;
  plannedBars: number;
  latestPlan: OfferPlanSummary | null;
};

export type OfferMaterialReport = {
  offer: {
    id: string;
    reference: string;
    revision: string;
    name: string;
    clientName: string | null;
    site: string | null;
  };
  generatedAt: string;
  materials: Array<{
    profile: string;
    rawLengthMm: number;
    quantity: number;
    totalWasteMm: number;
    kgPerMeter: number | null;
    netWeightKg: number | null;
    grossWeightKg: number | null;
    wasteRate: number;
  }>;
  bars: Array<{
    reference: string;
    profile: string;
    rawLengthMm: number;
    usedLengthMm: number;
    wasteMm: number;
    status: CuttingBarStatus;
    cuttingPlanReference: string;
    machine: { id: string; name: string } | null;
    netWeightKg: number | null;
    grossWeightKg: number | null;
    items: Array<{ reference: string; sequenceNumber: number; lengthMm: number }>;
  }>;
  totals: {
    barCount: number;
    totalRawLengthMm: number;
    totalWasteMm: number;
    profileCount: number;
    netWeightKg: number;
    grossWeightKg: number;
    profilesWithoutWeight: string[];
    profilesWithoutNetWeight: string[];
    wasteRate: number;
  };
};

export type OfferDetail = ManagedOffer & {
  cuttingPlans: OfferPlanSummary[];
};

export type OfferProductionSummary = {
  offer: {
    id: string;
    reference: string;
    status: OfferStatus;
  };
  totals: {
    pieceRows: number;
    totalUnits: number;
    manufacturedUnits: number;
    resolvedUnits: number;
    acceptedUnits: number;
    scrappedUnits: number;
    pendingQuality: number;
    activeAssignments: number;
    activeOperations: number;
    activeBarAssignments: number;
    activeProductionRuns: number;
    productionRate: number;
    completionRate: number;
  };
  statusCounts: Record<string, number>;
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  pieces: Array<{
    id: string;
    reference: string;
    profile: string;
    quantity: number;
    status: string;
    completedUnits: number;
    resolvedUnits: number;
    progressRate: number;
  }>;
};

export type OfferPayload = {
  reference: string;
  revision: string;
  name: string;
  clientId?: string | null;
  site?: string;
  description?: string;
};

export type ManagedClient = {
  id: string;
  name: string;
  taxId: string | null;
  phoneNumbers: string[];
  emails: string[];
  imageUrl: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  offerCount: number;
};

export type ClientPayload = {
  name: string;
  taxId?: string | null;
  phoneNumbers: string[];
  emails: string[];
};

export type ClientDirectoryStatus = "ACTIVE" | "ARCHIVED" | "ALL";

export type ClientDirectoryFilters = {
  search?: string;
  status?: ClientDirectoryStatus;
};

export function getClientsRequest(
  options: ClientDirectoryFilters & {
    page?: number;
    pageSize?: number;
    includeArchived?: boolean;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  } = {},
): Promise<{
  clients: ManagedClient[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams();
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("pageSize", String(options.pageSize));
  if (options.includeArchived) params.set("includeArchived", "true");
  if (options.status) params.set("status", options.status);
  if (options.sortBy) params.set("sortBy", options.sortBy);
  if (options.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/clients${params.size ? `?${params}` : ""}`);
}

export function getClientsExportDataRequest(
  options: ClientDirectoryFilters = {},
): Promise<ManagedClient[]> {
  const params = new URLSearchParams();
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.status) params.set("status", options.status);
  return request(`/clients/export/data${params.size ? `?${params}` : ""}`);
}

export async function exportClientsRequest(options: ClientDirectoryFilters = {}): Promise<Blob> {
  const params = new URLSearchParams();
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.status) params.set("status", options.status);
  const response = await fetch(`${API_URL}/clients/export${params.size ? `?${params}` : ""}`, {
    credentials: "include",
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      code?: string;
      message?: string;
    } | null;
    throw new ApiError(
      response.status,
      payload?.code ?? "CLIENT_EXPORT_FAILED",
      payload?.message ?? "Impossible d’exporter le répertoire clients.",
    );
  }
  return response.blob();
}

export function getClientRequest(id: string): Promise<{ client: ManagedClient }> {
  return request(`/clients/${encodeURIComponent(id)}`);
}

export function createClientRequest(input: ClientPayload): Promise<ManagedClient> {
  return request("/clients", { method: "POST", body: JSON.stringify(input) });
}

export function updateClientRequest(
  id: string,
  input: Partial<ClientPayload>,
): Promise<ManagedClient> {
  return request(`/clients/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function archiveClientRequest(id: string): Promise<{ success: true }> {
  return request(`/clients/${encodeURIComponent(id)}/archive`, { method: "POST" });
}

export function restoreClientRequest(id: string): Promise<ManagedClient> {
  return request(`/clients/${encodeURIComponent(id)}/restore`, { method: "POST" });
}

export function uploadClientPhotoRequest(id: string, file: File): Promise<ManagedClient> {
  const formData = new FormData();
  formData.append("file", file);
  return uploadRequest(`/clients/${encodeURIComponent(id)}/photo`, formData);
}

export function removeClientPhotoRequest(id: string): Promise<{ success: true }> {
  return request(`/clients/${encodeURIComponent(id)}/photo`, { method: "DELETE" });
}

export function getClientPhotoUrl(id: string, version?: string): string {
  const base = `${API_URL}/clients/${encodeURIComponent(id)}/photo`;
  return version ? `${base}?v=${encodeURIComponent(version)}` : base;
}

export type FaconnageOptimizationStatus = "OPTIMAL" | "FEASIBLE" | "HEURISTIC";

export type FaconnageOptimizationRequest = {
  profiles: Array<{
    profile: string;
    kerfMm: number;
    requirements: Array<{ lengthMm: number; quantity: number }>;
    rawLengths: Array<{ lengthMm: number; quantity?: number }>;
  }>;
};

export type FaconnageCuttingBarPlan = {
  rawLengthMm: number;
  kerfMm?: number;
  cuts: Array<{ lengthMm: number; quantity: number }>;
  usedLengthMm: number;
  wasteMm: number;
  utilizationRate: number;
};

export type FaconnageCuttingPlanAlternative = {
  totalBars: number;
  totalRawLengthMm: number;
  totalUsedLengthMm: number;
  totalWasteMm: number;
  utilizationRate: number;
  bars: FaconnageCuttingBarPlan[];
};

export type FaconnageProfileOptimizationResult = FaconnageCuttingPlanAlternative & {
  profile: string;
  kerfMm?: number;
  status: FaconnageOptimizationStatus;
  requirementSummary: Array<{
    lengthMm: number;
    requestedQuantity: number;
    producedQuantity: number;
  }>;
  alternatives: FaconnageCuttingPlanAlternative[];
  diagnostics?: {
    solver: "HIGHS" | "INTERNAL";
    generatedPatternCount: number;
    columnGenerationIterations: number;
    columnGenerationConverged: boolean;
    exhaustivePatternSet: boolean;
    solveTimeMs: number;
  };
};

export type FaconnageOptimizationBatchResult = {
  profiles: FaconnageProfileOptimizationResult[];
  summary: {
    profileCount: number;
    totalBars: number;
    totalRawLengthMm: number;
    totalUsedLengthMm: number;
    totalWasteMm: number;
    utilizationRate: number;
  };
  plan?: {
    id: string;
    reference: string;
    status: CuttingPlanStatus;
    createdAt: string;
  };
  proposals?: CuttingPlanBarProposal[];
};

export function getApiBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configuredUrl) return configuredUrl;

  if (typeof window !== "undefined" && window.location.hostname) {
    const hostname = window.location.hostname;
    if (hostname !== "localhost" && hostname !== "127.0.0.1") {
      return `${window.location.protocol}//${hostname}:4000`;
    }
  }

  return "http://localhost:4000";
}

const API_URL = getApiBaseUrl();

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const activeRequestControllers = new Set<AbortController>();
let authEpoch = 0;

function createAbortError(): Error {
  if (typeof DOMException !== "undefined") return new DOMException("Request cancelled", "AbortError");
  const error = new Error("Request cancelled");
  error.name = "AbortError";
  return error;
}

function isAbortError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "name" in error
    ? (error as { name?: unknown }).name === "AbortError"
    : false;
}

export function abortAuthenticatedRequests(): void {
  authEpoch += 1;
  for (const controller of activeRequestControllers) controller.abort();
  activeRequestControllers.clear();
}

function trackRequest(callerSignal?: AbortSignal) {
  const controller = new AbortController();
  const epoch = authEpoch;
  const abortFromCaller = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener("abort", abortFromCaller, { once: true });
  }
  activeRequestControllers.add(controller);
  return {
    controller,
    epoch,
    release: () => {
      activeRequestControllers.delete(controller);
      callerSignal?.removeEventListener("abort", abortFromCaller);
    },
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  if (
    typeof navigator !== "undefined" &&
    !navigator.onLine &&
    method !== "GET" &&
    method !== "HEAD"
  ) {
    throw new ApiError(
      0,
      "OFFLINE",
      "Aucune action d’écriture n’est envoyée hors connexion. Rétablissez le réseau puis réessayez.",
    );
  }
  const tracked = trackRequest(init?.signal ?? undefined);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      signal: tracked.controller.signal,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch (error) {
    if (isAbortError(error) || tracked.epoch !== authEpoch) throw error;
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Le serveur est indisponible. Vérifiez votre connexion.",
    );
  } finally {
    tracked.release();
  }
  const payload = (await response.json().catch(() => null)) as {
    code?: string;
    message?: string;
    details?: unknown;
  } | null;
  if (tracked.epoch !== authEpoch) throw createAbortError();
  if (!response.ok)
    throw new ApiError(
      response.status,
      payload?.code ?? "API_ERROR",
      payload?.message ?? "Une erreur est survenue.",
      payload?.details,
    );
  return payload as T;
}

async function uploadRequest<T>(path: string, formData: FormData): Promise<T> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new ApiError(
      0,
      "OFFLINE",
      "Aucune image n’est envoyée hors connexion. Rétablissez le réseau puis réessayez.",
    );
  }
  const tracked = trackRequest();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      body: formData,
      credentials: "include",
      signal: tracked.controller.signal,
    });
  } catch (error) {
    if (isAbortError(error) || tracked.epoch !== authEpoch) throw error;
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Le serveur est indisponible. Vérifiez votre connexion.",
    );
  } finally {
    tracked.release();
  }
  const payload = (await response.json().catch(() => null)) as {
    code?: string;
    message?: string;
    details?: unknown;
  } | null;
  if (tracked.epoch !== authEpoch) throw createAbortError();
  if (!response.ok)
    throw new ApiError(
      response.status,
      payload?.code ?? "API_ERROR",
      payload?.message ?? "Une erreur est survenue.",
      payload?.details,
    );
  return payload as T;
}

export function loginRequest(input: {
  username: string;
  password: string;
}): Promise<{ user: AuthenticatedUser }> {
  return request("/auth/login", { method: "POST", body: JSON.stringify(input) });
}

export function getCurrentUser(): Promise<{ user: AuthenticatedUser }> {
  return request("/auth/me");
}

export function logoutRequest(): Promise<{ success: true }> {
  return request("/auth/logout", { method: "POST" });
}

export function changePasswordRequest(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: true }> {
  return request("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getDashboardOverviewRequest(days = 14): Promise<DashboardOverview> {
  return request(`/dashboard/overview?days=${encodeURIComponent(days)}`);
}

export function getSettingsRequest(): Promise<{ settings: UserSettings }> {
  return request("/settings");
}

export function updateSettingsRequest(input: {
  density: "comfortable" | "compact";
  notificationsEnabled: boolean;
}): Promise<{ settings: UserSettings }> {
  return request("/settings", { method: "PATCH", body: JSON.stringify(input) });
}

export function getNotificationsRequest(
  options: {
    page: number;
    pageSize: number;
    search?: string;
    eventType?: string;
    unreadOnly?: boolean;
    includeEventTypes?: boolean;
  } = { page: 1, pageSize: 20 },
): Promise<{
  notifications: ManagedNotification[];
  unreadCount: number;
  eventTypes: string[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams({
    page: String(options.page),
    pageSize: String(options.pageSize),
  });
  if (options.search) params.set("search", options.search);
  if (options.eventType) params.set("eventType", options.eventType);
  if (options.unreadOnly) params.set("unreadOnly", "true");
  if (options.includeEventTypes) params.set("includeEventTypes", "true");
  return request(`/notifications?${params.toString()}`);
}

export function markNotificationReadRequest(id: string): Promise<{ id: string; readAt: string }> {
  return request(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
}

export function markAllNotificationsReadRequest(): Promise<{
  updatedCount: number;
  readAt: string;
}> {
  return request("/notifications/read-all", { method: "POST" });
}

export function getUsersRequest(): Promise<{ users: ManagedUser[] }> {
  return request("/users");
}

export function getUsersPageRequest(options: {
  page: number;
  pageSize: number;
  search?: string;
  role?: string;
  active?: boolean;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<{
  users: ManagedUser[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  summary: { activeCount: number; adminCount: number; tabletAccessCount: number };
}> {
  const params = new URLSearchParams();
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.role && options.role !== "all") params.set("role", options.role);
  if (options?.active !== undefined) params.set("active", String(options.active));
  if (options?.sortBy) params.set("sortBy", options.sortBy);
  if (options?.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/users?${params.toString()}`);
}

export function createUserRequest(input: {
  username: string;
  displayName: string;
  role: UserRole;
  password: string;
}): Promise<{ user: ManagedUser }> {
  return request("/users", { method: "POST", body: JSON.stringify(input) });
}

export function updateUserRequest(
  id: string,
  input: { displayName: string; role: UserRole },
): Promise<{ user: ManagedUser }> {
  return request(`/users/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function setUserActiveRequest(id: string, active: boolean): Promise<{ user: ManagedUser }> {
  return request(`/users/${id}/${active ? "reactivate" : "disable"}`, { method: "POST" });
}

export function resetUserPasswordRequest(
  id: string,
  newPassword: string,
): Promise<{ success: true }> {
  return request(`/users/${id}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ newPassword }),
  });
}

export function setUserTabletAccessRequest(
  id: string,
  active: boolean,
): Promise<{ user: ManagedUser }> {
  return request(`/operators/${encodeURIComponent(id)}/${active ? "activate" : "deactivate"}`, {
    method: "POST",
  });
}

export function endUserMachineSessionRequest(userId: string): Promise<{ success: true }> {
  return request(`/production/operators/${encodeURIComponent(userId)}/machine-session/end`, {
    method: "POST",
  });
}

export function getOffersRequest(options?: {
  search?: string;
  includeArchived?: boolean;
  page?: number;
  pageSize?: number;
  status?: string;
  clientName?: string;
  site?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<{
  offers: ManagedOffer[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  facets: { clients: string[]; sites: string[] };
}> {
  const params = new URLSearchParams();
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.includeArchived) params.set("includeArchived", "true");
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.status && options.status !== "ALL") params.set("status", options.status);
  if (options?.clientName && options.clientName !== "ALL")
    params.set("clientName", options.clientName);
  if (options?.site && options.site !== "ALL") params.set("site", options.site);
  if (options?.sortBy) params.set("sortBy", options.sortBy);
  if (options?.sortDirection) params.set("sortDirection", options.sortDirection);
  const query = params.toString();
  return request(`/offers${query ? `?${query}` : ""}`);
}

export function getOfferRequest(id: string): Promise<{ offer: OfferDetail }> {
  return request(`/offers/${encodeURIComponent(id)}`);
}

export function getOfferProductionSummaryRequest(
  id: string,
  options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  },
): Promise<{ summary: OfferProductionSummary }> {
  const params = new URLSearchParams();
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.status && options.status !== "ALL") params.set("status", options.status);
  if (options?.sortBy) params.set("sortBy", options.sortBy);
  if (options?.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/offers/${encodeURIComponent(id)}/production-summary?${params.toString()}`);
}

export function createOfferRequest(input: OfferPayload): Promise<{ offer: OfferDetail }> {
  return request("/offers", { method: "POST", body: JSON.stringify(input) });
}

export function updateOfferRequest(
  id: string,
  input: Partial<Omit<OfferPayload, "reference">> & { status?: Exclude<OfferStatus, "ARCHIVED"> },
): Promise<{ offer: OfferDetail }> {
  return request(`/offers/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function overrideOfferStatusRequest(
  id: string,
  status: Exclude<OfferStatus, "ARCHIVED">,
): Promise<{ offer: OfferDetail }> {
  return request(`/offers/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function archiveOfferRequest(id: string): Promise<{ offer: OfferDetail }> {
  return request(`/offers/${encodeURIComponent(id)}/archive`, { method: "POST" });
}

export function restoreOfferRequest(id: string): Promise<{ offer: OfferDetail }> {
  return request(`/offers/${encodeURIComponent(id)}/restore`, { method: "POST" });
}

export function deleteOfferRequest(id: string): Promise<{ success: true }> {
  return request(`/offers/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function getMachinesRequest(): Promise<{ machines: ManagedMachine[] }> {
  return request("/machines");
}

export function getMachinesPageRequest(options: {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<{
  machines: ManagedMachine[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  statusCounts: Record<string, number>;
}> {
  const params = new URLSearchParams();
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.status && options.status !== "ALL") params.set("status", options.status);
  if (options?.sortBy) params.set("sortBy", options.sortBy);
  if (options?.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/machines?${params.toString()}`);
}

export function getMachineRequest(
  id: string,
  options: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  } = {},
): Promise<{ machine: MachineDetail }> {
  const params = new URLSearchParams();
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("pageSize", String(options.pageSize));
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.status && options.status !== "ALL") params.set("status", options.status);
  if (options.sortBy) params.set("sortBy", options.sortBy);
  if (options.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/machines/${encodeURIComponent(id)}?${params.toString()}`);
}

export function getMachineReleasableBarsRequest(
  id: string,
  options: { page?: number; pageSize?: number; search?: string } = {},
): Promise<{
  bars: Array<{ id: string; offerId: string; offerReference: string; reference: string }>;
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams();
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("pageSize", String(options.pageSize));
  if (options.search?.trim()) params.set("search", options.search.trim());
  return request(`/machines/${encodeURIComponent(id)}/releasable-bars?${params.toString()}`);
}

export function getMachineQueueRequest(
  id: string,
  options: { page?: number; pageSize?: number; search?: string } = {},
): Promise<{
  machine: MachineDetail;
  queue: MachineDetail["queue"];
  pagination: MachineDetail["queuePagination"];
  activeOperationCount: number;
  activeProductionRunCount: number;
}> {
  const params = new URLSearchParams();
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("pageSize", String(options.pageSize));
  if (options.search?.trim()) params.set("search", options.search.trim());
  return request(`/machines/${encodeURIComponent(id)}/queue?${params.toString()}`);
}

export function createMachineRequest(input: {
  name: string;
  internalNumber: string;
  type: string;
  status: MachineStatus;
  description?: string;
  location?: string;
}): Promise<{ machine: ManagedMachine }> {
  return request("/machines", { method: "POST", body: JSON.stringify(input) });
}

export function updateMachineRequest(
  id: string,
  input: { name: string; type: string; description?: string; location?: string },
): Promise<{ machine: ManagedMachine }> {
  return request(`/machines/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function deleteMachineRequest(
  id: string,
): Promise<{ machine: { id: string; name: string; internalNumber: string } }> {
  return request(`/machines/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function setMachineStatusRequest(
  id: string,
  status: MachineStatus,
): Promise<{ machine: ManagedMachine }> {
  const action =
    status === "MAINTENANCE" ? "maintenance" : status === "INACTIVE" ? "deactivate" : "reactivate";
  return request(`/machines/${id}/${action}`, { method: "POST" });
}

export type PieceProductionStatus = "PENDING" | "FACONNEE" | "AFFECTEE" | "LANCEE" | "FABRIQUEE";

export type ManagedPieceListItem = ManagedPiece & {
  offerId: string;
  productionStatusCounts: Record<PieceProductionStatus, number>;
  isUnstarted: boolean;
  canDelete: boolean;
  deleteBlockedReason: string | null;
};

export type PieceListQuery = {
  page?: number;
  pageSize?: number;
  dueDateFrom?: string;
  dueDateTo?: string;
  priority?: "HIGH" | "NORMAL" | "LOW";
  status?: "PLANNED" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "ARCHIVED";
  search?: string;
  profile?: string;
  designation?: string;
  sortBy?:
    | "reference"
    | "profile"
    | "quantity"
    | "status"
    | "quality"
    | "lengthMm"
    | "unitWeightKg"
    | "totalWeightKg"
    | "designation";
  sortDirection?: "asc" | "desc";
};
export type PieceListResponse = {
  pieces: ManagedPieceListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PieceListFacets = {
  profiles: string[];
  qualities: string[];
  designations: string[];
};

export type PiecePayload = {
  profile: string;
  quality?: string;
  lengthMm: number;
  unitWeightKg?: number;
  designation?: string;
  priority: PiecePriority;
  dueDate?: string;
};

function pieceListQueryString(query: PieceListQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const suffix = params.toString();
  return suffix ? `?${suffix}` : "";
}

export function getPiecesRequest(query: PieceListQuery = {}): Promise<PieceListResponse> {
  return request(`/pieces${pieceListQueryString(query)}`);
}

export function getPieceFacetsRequest(): Promise<PieceListFacets> {
  return request("/pieces/facets");
}

export async function getAllPiecesRequest(): Promise<{ pieces: ManagedPieceListItem[] }> {
  const firstPage = await getPiecesRequest({ page: 1, pageSize: 100 });
  if (firstPage.totalPages <= 1) return { pieces: firstPage.pieces };
  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
      getPiecesRequest({ page: index + 2, pageSize: firstPage.pageSize }),
    ),
  );
  return { pieces: [firstPage, ...remainingPages].flatMap((result) => result.pieces) };
}

export async function getPlanningPiecesRequest(query: {
  dueDateFrom: string;
  dueDateTo: string;
  search?: string;
  priority?: "HIGH" | "NORMAL" | "LOW";
  status?: "PLANNED" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "ARCHIVED";
}): Promise<{ pieces: ManagedPieceListItem[] }> {
  const first = await getPiecesRequest({ ...query, page: 1, pageSize: 100 });
  if (first.totalPages <= 1) return { pieces: first.pieces };
  const rest = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, index) =>
      getPiecesRequest({ ...query, page: index + 2, pageSize: 100 }),
    ),
  );
  return { pieces: [first, ...rest].flatMap((result) => result.pieces) };
}

export type ScheduleBoardQuery = {
  startAt: string;
  endAt: string;
  offerId?: string;
  machineId?: string;
  operatorId?: string;
  status?: "ALL" | "PLANNED" | "CANCELLED";
  search?: string;
  unscheduledPage?: number;
  pageSize?: number;
};

export type ScheduleEventWrite = {
  type: ScheduleEventType;
  title?: string;
  notes?: string;
  startAt: string;
  endAt: string;
  machineId: string;
  cuttingBarId?: string;
  leadOperatorId?: string;
  helperOperatorIds?: string[];
};

export type ScheduleBatchPreviewWrite = Omit<ScheduleBatchWrite, "cuttingBarIds"> & {
  cuttingBarIds?: string[];
};

export function getScheduleBoardRequest(query: ScheduleBoardQuery): Promise<ScheduleBoard> {
  const params = new URLSearchParams({ startAt: query.startAt, endAt: query.endAt });
  if (query.offerId) params.set("offerId", query.offerId);
  if (query.machineId) params.set("machineId", query.machineId);
  if (query.operatorId) params.set("operatorId", query.operatorId);
  if (query.status && query.status !== "PLANNED") params.set("status", query.status);
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.unscheduledPage) params.set("unscheduledPage", String(query.unscheduledPage));
  if (query.pageSize) params.set("pageSize", String(query.pageSize));
  return request(`/planning/board?${params.toString()}`);
}

export function getPlanningFirstEventDateRequest(query: { offerId?: string; machineId?: string } = {}): Promise<{ date: string | null; startAt: string | null }> {
  const params = new URLSearchParams();
  if (query.offerId) params.set("offerId", query.offerId);
  if (query.machineId) params.set("machineId", query.machineId);
  return request(`/planning/first-event-date${params.size ? `?${params.toString()}` : ""}`);
}

export function getScheduleEventRequest(id: string): Promise<{ event: ManagedScheduleEvent }> {
  return request(`/planning/events/${encodeURIComponent(id)}`);
}

export function getScheduleOfferDayRequest(offerId: string, date: string): Promise<ScheduleOfferDay> {
  const params = new URLSearchParams({ date });
  return request(`/planning/offers/${encodeURIComponent(offerId)}/day?${params.toString()}`);
}

export function createScheduleEventRequest(input: ScheduleEventWrite): Promise<{ event: ManagedScheduleEvent }> {
  return request("/planning/events", { method: "POST", body: JSON.stringify(input) });
}

export function previewScheduleBatchRequest(input: ScheduleBatchPreviewWrite): Promise<ScheduleBatchPreview> {
  return request("/planning/batches/preview", { method: "POST", body: JSON.stringify(input) });
}

export function createScheduleBatchRequest(input: ScheduleBatchWrite): Promise<{
  batchId: string;
  events: ManagedScheduleEvent[];
}> {
  return request("/planning/batches", { method: "POST", body: JSON.stringify(input) });
}

export function updateScheduleEventRequest(
  id: string,
  input: Partial<Pick<ScheduleEventWrite, "title" | "notes" | "startAt" | "endAt" | "leadOperatorId" | "helperOperatorIds">>,
): Promise<{ event: ManagedScheduleEvent }> {
  return request(`/planning/events/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function cancelScheduleEventRequest(id: string): Promise<{ event: ManagedScheduleEvent }> {
  return request(`/planning/events/${encodeURIComponent(id)}/cancel`, { method: "POST" });
}

export function getOfferPiecesRequest(
  offerId: string,
  query: PieceListQuery = {},
): Promise<PieceListResponse> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces${pieceListQueryString(query)}`);
}

export function getOfferPieceFacetsRequest(offerId: string): Promise<PieceListFacets> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/facets`);
}

export function getOfferNextPieceReferenceRequest(offerId: string): Promise<{ reference: string }> {
  return request(`/pieces/next-reference?offerId=${encodeURIComponent(offerId)}`);
}

export function getPieceRequest(id: string): Promise<{ piece: PieceDetail }> {
  return request(`/pieces/${encodeURIComponent(id)}`);
}

export function getOfferPieceRequest(offerId: string, id: string): Promise<{ piece: PieceDetail }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/${encodeURIComponent(id)}`);
}

export function previewPieceImportRequest(input: {
  filename: string;
  content: string;
  encoding?: "text" | "base64";
}): Promise<{ preview: PieceImportPreview }> {
  return request("/pieces/import/preview", { method: "POST", body: JSON.stringify(input) });
}

export function commitPieceImportRequest(input: {
  filename: string;
  content: string;
  encoding?: "text" | "base64";
}): Promise<{ result: PieceImportResult }> {
  return request("/pieces/import", { method: "POST", body: JSON.stringify(input) });
}

export function createPieceRequest(
  input: PiecePayload & { reference?: string; quantity: number },
): Promise<{ piece: ManagedPiece }> {
  return request("/pieces", { method: "POST", body: JSON.stringify(input) });
}

export function updatePieceRequest(
  id: string,
  input: PiecePayload,
): Promise<{ piece: ManagedPiece }> {
  return request(`/pieces/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function archivePieceRequest(id: string): Promise<{ piece: ManagedPiece }> {
  return request(`/pieces/${id}/archive`, { method: "POST" });
}

export function previewOfferPieceImportRequest(
  offerId: string,
  input: {
    filename: string;
    content: string;
    encoding?: "text" | "base64";
  },
): Promise<{ preview: PieceImportPreview }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/import/preview`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function commitOfferPieceImportRequest(
  offerId: string,
  input: {
    filename: string;
    content: string;
    encoding?: "text" | "base64";
  },
): Promise<{ result: PieceImportResult }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/import`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createOfferPieceRequest(
  offerId: string,
  input: PiecePayload & { reference?: string; quantity: number },
): Promise<{ piece: ManagedPiece }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createOfferPiecesBatchRequest(
  offerId: string,
  input: { pieces: Array<PiecePayload & { reference?: string; quantity: number }> },
): Promise<{ pieces: ManagedPiece[] }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/batch`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateOfferPieceRequest(
  offerId: string,
  id: string,
  input: PiecePayload,
): Promise<{ piece: ManagedPiece }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function archiveOfferPieceRequest(
  offerId: string,
  id: string,
): Promise<{ piece: ManagedPiece }> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/pieces/${encodeURIComponent(id)}/archive`,
    { method: "POST" },
  );
}

export function deleteUnusedOfferPiecesRequest(
  offerId: string,
  pieceIds: string[],
): Promise<{ deletedCount: number }> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/bulk`, {
    method: "DELETE",
    body: JSON.stringify({ pieceIds }),
  });
}

export function getAvailableProfilesRequest(): Promise<{
  profiles: AvailableProfile[];
  totalProfiles: number;
  totalPieceRows: number;
}> {
  return request("/pieces/profiles");
}

export function getOfferAvailableProfilesRequest(offerId: string): Promise<{
  profiles: AvailableProfile[];
  totalProfiles: number;
  totalPieceRows: number;
}> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/profiles`);
}

export function prepareFaconnageRequest(profiles: string[]): Promise<{
  preparation: FaconnagePreparation;
}> {
  return request("/pieces/faconnage/prepare", {
    method: "POST",
    body: JSON.stringify({ profiles }),
  });
}

export function prepareOfferFaconnageRequest(
  offerId: string,
  profiles: string[],
): Promise<{
  preparation: FaconnagePreparation;
}> {
  return request(`/offers/${encodeURIComponent(offerId)}/pieces/faconnage/prepare`, {
    method: "POST",
    body: JSON.stringify({ profiles }),
  });
}

export function optimizeFaconnageRequest(
  offerId: string,
  input: FaconnageOptimizationRequest,
): Promise<{ optimization: FaconnageOptimizationBatchResult }> {
  return request(`/offers/${encodeURIComponent(offerId)}/faconnage/optimize`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getOfferCuttingPlansRequest(
  offerId: string,
  page = 1,
  pageSize = 10,
): Promise<{
  plans: OfferPlanSummary[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/faconnage/plans?page=${page}&pageSize=${pageSize}`,
  );
}

export function deleteDraftCuttingPlanRequest(
  offerId: string,
  planId: string,
): Promise<{ plan: { id: string; reference: string; deletedAt: string } }> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/faconnage/plans/${encodeURIComponent(planId)}`,
    { method: "DELETE" },
  );
}

export function getOfferCuttingPlanRequest(
  offerId: string,
  planId: string,
): Promise<{ optimization: FaconnageOptimizationBatchResult }> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/faconnage/plans/${encodeURIComponent(planId)}`,
  );
}

export function validateCuttingPlanBarsRequest(
  offerId: string,
  planId: string,
  proposalIds: string[],
): Promise<{
  plan: {
    id: string;
    reference: string;
    status: CuttingPlanStatus;
    validatedBarCount: number;
    remainingBarCount: number;
    barsCreated: number;
  };
}> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/faconnage/plans/${encodeURIComponent(planId)}/validate`,
    { method: "POST", body: JSON.stringify({ proposalIds }) },
  );
}

export function cancelCuttingPlanRequest(
  offerId: string,
  planId: string,
): Promise<{ plan: { id: string; status: "CANCELLED"; cancelledAt: string } }> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/faconnage/plans/${encodeURIComponent(planId)}/cancel`,
    { method: "POST" },
  );
}

export function reviseValidatedCuttingPlanRequest(
  offerId: string,
  planId: string,
): Promise<{
  plan: {
    id: string;
    status: "CANCELLED";
    cancelledBarCount: number;
    releasedPieceUnitCount: number;
  };
}> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/faconnage/plans/${encodeURIComponent(planId)}/revise`,
    { method: "POST" },
  );
}

export function getOfferBarsRequest(
  offerId: string,
  options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    profile?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  },
): Promise<{
  bars: ManagedCuttingBar[];
  statusCounts: Record<string, number>;
  profiles: string[];
  total: number;
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams();
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.status && options.status !== "ALL") params.set("status", options.status);
  if (options?.profile && options.profile !== "ALL") params.set("profile", options.profile);
  if (options?.sortBy) params.set("sortBy", options.sortBy);
  if (options?.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/offers/${encodeURIComponent(offerId)}/bars?${params.toString()}`);
}

export function getOfferBarSummaryRequest(offerId: string): Promise<{
  statusCounts: Record<string, number>;
  total: number;
}> {
  return request(`/offers/${encodeURIComponent(offerId)}/bar-summary`);
}

export function getOfferMaterialReportRequest(offerId: string): Promise<OfferMaterialReport> {
  return request(`/offers/${encodeURIComponent(offerId)}/material-report`);
}

export function getOfferBarRequest(
  offerId: string,
  barId: string,
): Promise<{ bar: ManagedCuttingBar }> {
  return request(`/offers/${encodeURIComponent(offerId)}/bars/${encodeURIComponent(barId)}`);
}

export function getOfferBarAssignmentsRequest(
  offerId: string,
  options: {
    availablePage: number;
    assignmentPage: number;
    pageSize: number;
    search?: string;
    machineId?: string;
  },
): Promise<{
  availableBars: ManagedCuttingBar[];
  assignments: ManagedBarAssignment[];
  availableCount: number;
  assignmentCount: number;
  machines: Array<{ machineId: string; assignmentCount: number }>;
  pagination: {
    available: { page: number; pageSize: number; total: number; totalPages: number };
    assignments: { page: number; pageSize: number; total: number; totalPages: number };
  };
}> {
  const params = new URLSearchParams({
    availablePage: String(options.availablePage),
    assignmentPage: String(options.assignmentPage),
    pageSize: String(options.pageSize),
  });
  if (options.search) params.set("search", options.search);
  if (options.machineId) params.set("machineId", options.machineId);
  return request(`/offers/${encodeURIComponent(offerId)}/bar-assignments?${params.toString()}`);
}

export function assignOfferBarsRequest(
  offerId: string,
  input: { machineId: string; barIds: string[] },
): Promise<{ assignedCount: number }> {
  return request(`/offers/${encodeURIComponent(offerId)}/bar-assignments`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function unassignOfferBarRequest(
  offerId: string,
  barId: string,
): Promise<{ bar: ManagedCuttingBar }> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/bars/${encodeURIComponent(barId)}/unassign`,
    { method: "POST" },
  );
}

export function cancelOfferBarRequest(
  offerId: string,
  barId: string,
): Promise<{ bar: ManagedCuttingBar }> {
  return request(`/offers/${encodeURIComponent(offerId)}/bars/${encodeURIComponent(barId)}`, {
    method: "DELETE",
  });
}

export function getPieceImageUrl(pieceId: string, imageId: string): string {
  return `${API_URL}/pieces/${encodeURIComponent(pieceId)}/images/${encodeURIComponent(imageId)}`;
}

export function getOfferPieceImageUrl(offerId: string, pieceId: string, imageId: string): string {
  return `${API_URL}/offers/${encodeURIComponent(offerId)}/pieces/${encodeURIComponent(pieceId)}/images/${encodeURIComponent(imageId)}`;
}

export function getApiResourceUrl(path: string): string {
  return `${API_URL}${path}`;
}

export function uploadPieceImageRequest(
  pieceId: string,
  file: File,
): Promise<{ image: PieceImage }> {
  const formData = new FormData();
  formData.append("file", file);
  return uploadRequest(`/pieces/${encodeURIComponent(pieceId)}/images`, formData);
}

export function uploadOfferPieceImageRequest(
  offerId: string,
  pieceId: string,
  file: File,
): Promise<{ image: PieceImage }> {
  const formData = new FormData();
  formData.append("file", file);
  return uploadRequest(
    `/offers/${encodeURIComponent(offerId)}/pieces/${encodeURIComponent(pieceId)}/images`,
    formData,
  );
}

export function removePieceImageRequest(
  pieceId: string,
  imageId: string,
): Promise<{ success: true }> {
  return request(`/pieces/${encodeURIComponent(pieceId)}/images/${encodeURIComponent(imageId)}`, {
    method: "DELETE",
  });
}

export function removeOfferPieceImageRequest(
  offerId: string,
  pieceId: string,
  imageId: string,
): Promise<{ success: true }> {
  return request(
    `/offers/${encodeURIComponent(offerId)}/pieces/${encodeURIComponent(pieceId)}/images/${encodeURIComponent(imageId)}`,
    {
      method: "DELETE",
    },
  );
}

export type AssignmentPayload = {
  pieceUnitId: string;
  machineId: string;
  queuePosition?: number;
  reason?: string;
};

export type ReassignAssignmentPayload = {
  machineId: string;
  queuePosition?: number;
  reason: string;
};

export function getAssignmentsRequest(options: {
  offerId?: string;
  page: number;
  pageSize: number;
  search?: string;
  machineId?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}): Promise<{
  assignments: ManagedAssignment[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  availableUnitCount: number;
  activeMachineCount: number;
}> {
  const params = new URLSearchParams({
    page: String(options.page),
    pageSize: String(options.pageSize),
  });
  if (options.offerId) params.set("offerId", options.offerId);
  if (options.search) params.set("search", options.search);
  if (options.machineId) params.set("machineId", options.machineId);
  if (options.sortBy) params.set("sortBy", options.sortBy);
  if (options.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/assignments?${params.toString()}`);
}

export function getAvailableAssignmentUnitsRequest(options: {
  offerId?: string;
  page: number;
  pageSize: number;
  search?: string;
}): Promise<{
  availableUnits: AssignablePieceUnit[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams({
    page: String(options.page),
    pageSize: String(options.pageSize),
  });
  if (options.offerId) params.set("offerId", options.offerId);
  if (options.search) params.set("search", options.search);
  return request(`/assignments/available-units?${params.toString()}`);
}

export function createAssignmentRequest(
  input: AssignmentPayload,
): Promise<{ assignment: ManagedAssignment }> {
  return request("/assignments", { method: "POST", body: JSON.stringify(input) });
}

export function reassignAssignmentRequest(
  id: string,
  input: ReassignAssignmentPayload,
): Promise<{ assignment: ManagedAssignment }> {
  return request(`/assignments/${id}/reassign`, { method: "POST", body: JSON.stringify(input) });
}

export function unassignAssignmentRequest(
  id: string,
  reason: string,
): Promise<{ assignment: ManagedAssignment }> {
  return request(`/assignments/${id}/unassign`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function getProductionCurrentRequest(
  machineId?: string,
  offerId?: string,
): Promise<{
  current: ManagedProductionOperation | null;
  queue: ProductionQueueItem[];
}> {
  const params = new URLSearchParams();
  if (machineId) params.set("machineId", machineId);
  if (offerId) params.set("offerId", offerId);
  const query = params.toString();
  return request(`/production/current${query ? `?${query}` : ""}`);
}

export function startProductionRequest(input: {
  pieceUnitId: string;
  machineId: string;
}): Promise<{ operation: ManagedProductionOperation }> {
  return request("/production/start", { method: "POST", body: JSON.stringify(input) });
}

export function completeProductionUnitRequest(
  operationId: string,
): Promise<{ operation: ManagedProductionOperation }> {
  return request(`/production/${operationId}/unit-complete`, { method: "POST" });
}

export function finishProductionRequest(
  operationId: string,
): Promise<{ operation: ManagedProductionOperation }> {
  return request(`/production/${operationId}/complete`, { method: "POST" });
}

export function operatorTabletLoginRequest(input: { username: string; password: string }): Promise<{
  operator: OperatorIdentity;
  expiresAt: string;
}> {
  return request("/production/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCurrentTabletOperatorRequest(): Promise<{ operator: OperatorIdentity }> {
  return request("/production/auth/me");
}

export function operatorTabletHeartbeatRequest(): Promise<{
  success: true;
  operatorId: string;
  serverTime: string;
}> {
  return request("/production/presence/heartbeat", { method: "POST" });
}

export function operatorTabletLogoutRequest(): Promise<{ success: true }> {
  return (async () => {
    const tabletLogout = request<{ success: true }>("/production/auth/logout", {
      method: "POST",
    });
    // Operators enter through the shared sign-in, which also creates the regular
    // app session. Revoke that session too so disconnect really signs out the user.
    const appLogout = request<{ success: true }>("/auth/logout", { method: "POST" }).catch(
      () => null,
    );
    const result = await tabletLogout;
    await appLogout;
    return result;
  })();
}

export function getTabletMachinesRequest(): Promise<{ machines: TabletMachineOption[] }> {
  return request("/production/machines");
}

export type AvailableTabletOperator = OperatorIdentity & {
  isOnline: boolean;
  lastSeenAt: string | null;
  isAvailable: boolean;
  activeMachineName: string | null;
};

export function getAvailableOperatorsRequest(): Promise<{ operators: AvailableTabletOperator[] }> {
  return request("/production/operators/available");
}

export function getTabletNotificationsRequest(): Promise<ManagedNotificationsPage> {
  return request("/production/notifications");
}

export function markTabletNotificationReadRequest(
  id: string,
): Promise<{ id: string; readAt: string }> {
  return request(`/production/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
}

export type TabletSessionProjection = {
  session: MachineSessionSummary | null;
  operatorsWithUnfinishedProduction?: string[];
  offers: Array<{ id: string; reference: string; name: string; barCount: number }>;
  bars: ManagedCuttingBar[];
  activeRun: TabletProductionRun | null;
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
};

export function startMachineSessionRequest(input: {
  machineId: string;
  helperOperatorIds: string[];
}): Promise<TabletSessionProjection> {
  return request("/production/sessions", { method: "POST", body: JSON.stringify(input) });
}

export function updateMachineSessionTeamRequest(
  sessionId: string,
  input: { helperOperatorIds: string[] },
): Promise<{ success: true; addedCount: number; removedCount: number; machineId: string }> {
  return request(`/production/sessions/${encodeURIComponent(sessionId)}/team`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function getCurrentMachineSessionRequest(
  options: { page?: number; pageSize?: number; search?: string; offerId?: string } = {},
): Promise<TabletSessionProjection> {
  const params = new URLSearchParams();
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/production/sessions/current${query ? `?${query}` : ""}`);
}

export function endMachineSessionRequest(sessionId: string): Promise<{ success: true }> {
  return request(`/production/sessions/${encodeURIComponent(sessionId)}/end`, { method: "POST" });
}

export function getTabletBarRequest(barId: string): Promise<{
  bar: ManagedCuttingBar;
  session: MachineSessionSummary;
}> {
  return request(`/production/bars/${encodeURIComponent(barId)}`);
}

export function startTabletBarRequest(barId: string): Promise<{ run: TabletProductionRun }> {
  return request(`/production/bars/${encodeURIComponent(barId)}/start`, { method: "POST" });
}

export function getTabletRunRequest(runId: string): Promise<{ run: TabletProductionRun }> {
  return request(`/production/runs/${encodeURIComponent(runId)}`);
}

export function finishTabletRunRequest(runId: string): Promise<{ run: TabletProductionRun }> {
  return request(`/production/runs/${encodeURIComponent(runId)}/finish`, { method: "POST" });
}

export function cancelTabletRunRequest(runId: string): Promise<{ run: TabletProductionRun }> {
  return request(`/production/runs/${encodeURIComponent(runId)}/cancel`, { method: "POST" });
}

export function reportTabletNonConformityRequest(
  runId: string,
  input: { pieceUnitId: string; reason: ProductionNonConformityReason; comment?: string },
): Promise<{ nonConformity: ProductionNonConformity }> {
  return request(`/production/runs/${encodeURIComponent(runId)}/non-conformities`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getProductionMonitorRequest(
  input: {
    offerId?: string;
    machineId?: string;
    status?: "FACONNEE" | "AFFECTEE" | "LANCEE" | "FABRIQUEE";
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  } = {},
): Promise<{
  bars: ProductionMonitorBar[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  counts: {
    shaped: number;
    assigned: number;
    inProgress: number;
    fabricated: number;
    openNonConformities: number;
  };
}> {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => {
    if (value) params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/production/monitor${query ? `?${query}` : ""}`);
}

export function getProductionNonConformitiesRequest(
  input: {
    offerId?: string;
    machineId?: string;
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  } = {},
): Promise<{
  nonConformities: ProductionNonConformity[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => {
    if (value) params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/production/non-conformities${query ? `?${query}` : ""}`);
}

export function getQualityPendingRequest(
  offerId?: string,
  options?: {
    page?: number;
    pageSize?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  },
): Promise<{
  units: ManagedQualityPendingUnit[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams();
  if (offerId) params.set("offerId", offerId);
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.sortBy) params.set("sortBy", options.sortBy);
  if (options?.sortDirection) params.set("sortDirection", options.sortDirection);
  return request(`/quality/pending?${params.toString()}`);
}

export function getQualityHistoryRequest(
  offerId?: string,
  options?: { page?: number; pageSize?: number; search?: string; result?: string },
): Promise<{
  controls: ManagedQualityControl[];
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
}> {
  const params = new URLSearchParams();
  if (offerId) params.set("offerId", offerId);
  if (options?.page) params.set("page", String(options.page));
  if (options?.pageSize) params.set("pageSize", String(options.pageSize));
  if (options?.search?.trim()) params.set("search", options.search.trim());
  if (options?.result && options.result !== "ALL") params.set("result", options.result);
  return request(`/quality/history?${params.toString()}`);
}

export function validateQualityRequest(
  pieceUnitId: string,
  input: {
    result: "CONFORM" | "NON_CONFORM";
    comment?: string;
    defectCategory?: QualityDefectCategory;
  },
): Promise<{ control: ManagedQualityControl }> {
  return request(`/quality/${pieceUnitId}/validate`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function requestQualityDisposition(
  pieceUnitId: string,
  input: { type: "REWORK" | "SCRAP" | "REMAKE" | "DEVIATION"; reason: string },
): Promise<{ disposition: QualityDisposition }> {
  return request(`/quality/${pieceUnitId}/disposition`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function decideQualityDeviation(
  dispositionId: string,
  input: { decision: "APPROVE" | "REJECT"; comment?: string },
): Promise<{ disposition: QualityDisposition }> {
  return request(`/quality/dispositions/${dispositionId}/decision`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getQualityDefectImageUrl(qualityControlId: string, imageId: string): string {
  return `${API_URL}/quality/controls/${encodeURIComponent(qualityControlId)}/images/${encodeURIComponent(imageId)}`;
}

export function uploadQualityDefectImageRequest(
  qualityControlId: string,
  file: File,
): Promise<{ image: QualityControlImage }> {
  const formData = new FormData();
  formData.append("file", file);
  return uploadRequest(
    `/quality/controls/${encodeURIComponent(qualityControlId)}/images`,
    formData,
  );
}

export function removeQualityDefectImageRequest(
  qualityControlId: string,
  imageId: string,
): Promise<{ success: true }> {
  return request(
    `/quality/controls/${encodeURIComponent(qualityControlId)}/images/${encodeURIComponent(imageId)}`,
    { method: "DELETE" },
  );
}

export type HistoryQueryInput = {
  page?: number;
  pageSize?: number;
  search?: string;
  eventType?: string;
  entityType?: string;
  actorUserId?: string;
  entityId?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};

export function getHistoryRequest(input: HistoryQueryInput = {}): Promise<HistoryPage> {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/history${query ? `?${query}` : ""}`);
}

export function getOfferHistoryRequest(
  id: string,
  input: HistoryQueryInput = {},
): Promise<HistoryPage> {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/history/offers/${encodeURIComponent(id)}${query ? `?${query}` : ""}`);
}

export function getPieceHistoryRequest(
  id: string,
  input: HistoryQueryInput = {},
): Promise<HistoryPage> {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/history/pieces/${encodeURIComponent(id)}${query ? `?${query}` : ""}`);
}

export function getMachineHistoryRequest(
  id: string,
  input: HistoryQueryInput = {},
): Promise<HistoryPage> {
  const params = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const query = params.toString();
  return request(`/history/machines/${encodeURIComponent(id)}${query ? `?${query}` : ""}`);
}
