import { getApiEndpoints } from "../config/env";
import type { VendorServiceKey } from "../config/services";

export type VerificationStatus = 1 | 2 | 3;

export interface VendorProfile {
  id: string;
  name: string;
  mobileNumber?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  orderRangeKm?: number | null;
  maxPeopleCapacity?: number | null;
  maxPersonQuantity?: number | null;
  parkingCapacity?: number | null;
  roomsCount?: number | null;
  minPrice?: number | string | null;
  maxPrice?: number | string | null;
  venueTypeId?: string | null;
  experienceYears?: number | null;
  bio?: string | null;
  profileImageUrl?: string | null;
  penCardNumber?: string | null;
  penCardUrl?: string | null;
  penCardImageUrl?: string | null;
  addharCard?: string | null;
  addharCardUrl?: string | null;
  addharCardImageUrl?: string | null;
  fssaiNumber?: string | null;
  fssaiLicenseUrl?: string | null;
  gstNumber?: string | null;
  gstCertificateUrl?: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason?: string | null;
  isActive?: boolean;
  createdAt?: string;
}

export interface VendorOrder {
  id: string;
  orderNumber: string;
  title?: string | null;
  purpose?: string | null;
  peopleCount?: number | null;
  totalPersons?: number | null;
  bookingDates?: string[];
  bookingDateTime?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  totalAmount: number | string;
  orderStatus: number; // Catering COMPLETED = 6; Makeup/Mehedi/Pandit COMPLETED = 3
  serviceStatus: number; // 0=NOT_STARTED, 1=ON_THE_WAY, 2=STARTED, 3=COMPLETED
  adminVerify?: boolean;
  payment?: {
    amountPaid?: number | string;
    amountDue?: number | string;
    paymentStatus?: number;
  } | null;
  addressDetails?: {
    flatOrHouse?: string | null;
    streetOrArea?: string | null;
    city?: string | null;
    state?: string | null;
    pinCode?: string | null;
  } | null;
  createdAt?: string;
}

export interface VendorRequestItem {
  id: string;
  status: number; // 1=PENDING, 2=APPROVED, 3=COMPLETED, 4=CANCELLED
  requirement?: {
    title?: string;
    description?: string;
    peopleCount?: number | null;
    budget?: number | string | null;
    eventDate?: string[];
  } | null;
  orderResponse?: {
    id: string;
    title: string;
    description: string;
    budget: number | string;
    orderStatus: number;
  } | null;
}

export interface VendorBalance {
  totalCompletedOrders?: number;
  totalOrdersCompleted?: number;
  totalEarnings?: number | string;
  totalNetEarned?: number | string;
  totalEarned?: number | string;
  currentBalance?: number | string;
  availableBalance?: number | string;
  pendingPayoutAmount?: number | string;
  totalWithdrawn?: number | string;
}

export interface VendorAccount {
  id?: string;
  payoutMethod: "BANK" | "UPI" | "BOTH";
  accountHolderName?: string | null;
  accountNumber?: string | null;
  ifscCode?: string | null;
  bankName?: string | null;
  branchName?: string | null;
  upiId?: string | null;
  verificationStatus: number;
  rejectionReason?: string | null;
}

export interface VendorPayout {
  id: string;
  payoutNumber?: string | null;
  amount?: number | string;
  requestedAmount?: number | string;
  transferMode?: string | null;
  payoutMethod?: string | null;
  payoutStatus?: number;
  status?: number;
  createdAt: string;
}

export interface VendorLedger {
  id: string;
  entryType: number; // 1=CREDIT, 2=DEBIT
  amount?: number | string;
  netAmount?: number | string;
  description?: string | null;
  remarks?: string | null;
  balanceAfter?: number | string;
  createdAt: string;
}

export interface AdminCategoryItem {
  id: string;
  name: string;
  image?: string | null;
  categoryType: number;
  status: boolean;
}

export interface ServiceCategoryMapping {
  id: string;
  categoryId: string;
  categoryName?: string | null;
  description?: string | null;
  status: boolean;
  media?: { id: string; mediaUrl: string; mediaType: string; caption?: string | null }[];
}

export interface AvailabilitySlot {
  id: string;
  startTime: string;
  endTime: string;
}

export interface ClosedDateItem {
  id: string;
  closeDate: string;
  reason?: string | null;
}

type ValidationIssue = {
  field?: string;
  message?: string;
};

type Envelope<T> = {
  success?: boolean;
  message?: string;
  errors?: ValidationIssue[];
  data?: T;
  items?: T;
};

function formatApiError(body: Envelope<unknown> | null, status: number): string {
  if (body?.errors && Array.isArray(body.errors) && body.errors.length > 0) {
    const parts = body.errors
      .map((err) => {
        const msg = (err.message || "Invalid value").replace(
          /Invalid input: expected .+?, received undefined/i,
          "is required",
        );
        return err.field ? `${err.field}: ${msg}` : msg;
      })
      .filter(Boolean);
    if (parts.length > 0) return parts.join(" • ");
  }
  return body?.message || `Request failed (${status})`;
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<Envelope<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error("Server unreachable. Check backend status & Server Host IP in Profile settings.");
  }
  const body = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || (body && body.success === false)) {
    throw new Error(formatApiError(body, res.status));
  }
  return body ?? {};
}

function asArray<T>(env: Envelope<T[]>): T[] {
  if (Array.isArray(env.items)) return env.items;
  if (Array.isArray(env.data)) return env.data;
  const nested = env.data as unknown as Record<string, unknown> | undefined;
  if (nested) {
    for (const k of ["rows", "items", "orders", "payouts", "ledgers", "requests", "profiles"]) {
      if (Array.isArray(nested[k])) return nested[k] as T[];
    }
  }
  return [];
}

function getServiceConfig(key: VendorServiceKey) {
  const ep = getApiEndpoints();
  switch (key) {
    case "halwae":
      return {
        base: ep.cateringUrl,
        prefix: "/admin",
        userIdParam: "cateringManId",
        profileIdParam: "cateringManProfileId",
        profileGetPath: "/admin/profile",
        profileUpdatePath: "/admin/update-profile",
        profileUpdateMethod: "PUT" as const,
        categoryGetPath: "/admin/category",
        categoryPost: "/admin/catering-category",
        categoryPatch: "/admin/catering-category",
        reqListPath: "/admin/requirement-request",
        reqIdKey: "requirementCateringRequestId",
        payoutListPath: "/admin/payouts",
        categoryType: ep.cateringCategoryType,
        completedStatus: 6,
      };
    case "marriage":
      return {
        base: ep.marriageUrl,
        prefix: "/admin",
        userIdParam: "venueManId",
        profileIdParam: "venueManProfileId",
        profileGetPath: "/admin/get-profile",
        profileUpdatePath: "/admin/update-profile",
        profileUpdateMethod: "PATCH" as const,
        categoryGetPath: "/admin/event-types",
        categoryPost: "/admin/event-types",
        categoryPatch: "/admin/event-types",
        reqListPath: "/admin/requirement-requests",
        reqIdKey: "requirementVenueRequestId",
        payoutListPath: "/admin/payout",
        categoryType: ep.marriageEventTypeCategoryType,
        completedStatus: 6,
      };
    case "makeup":
      return {
        base: ep.makeupUrl,
        prefix: "/makeup",
        userIdParam: "makeupManId",
        profileIdParam: "makeupManProfileId",
        profileGetPath: "/makeup/profile",
        profileUpdatePath: "/makeup/update-profile",
        profileUpdateMethod: "PUT" as const,
        categoryGetPath: "/makeup/category",
        categoryPost: "/makeup/category",
        categoryPatch: "/makeup/category",
        reqListPath: "/makeup/requirement-request",
        reqIdKey: "requirementRequestId",
        payoutListPath: "/makeup/payouts",
        categoryType: ep.makeupCategoryType,
        completedStatus: 3,
      };
    case "mehedi":
      return {
        base: ep.mehediUrl,
        prefix: "/mehedi",
        userIdParam: "mehediManId",
        profileIdParam: "mehediManProfileId",
        profileGetPath: "/mehedi/profile",
        profileUpdatePath: "/mehedi/update-profile",
        profileUpdateMethod: "PUT" as const,
        categoryGetPath: "/mehedi/category",
        categoryPost: "/mehedi/category",
        categoryPatch: "/mehedi/category",
        reqListPath: "/mehedi/requirement-request",
        reqIdKey: "requirementRequestId",
        payoutListPath: "/mehedi/payouts",
        categoryType: 9,
        completedStatus: 3,
      };
    case "pandit":
      return {
        base: ep.panditUrl,
        prefix: "/admin",
        userIdParam: "panditId",
        profileIdParam: "panditProfileId",
        profileGetPath: "/admin/profile",
        profileUpdatePath: "/admin/update-profile",
        profileUpdateMethod: "PUT" as const,
        categoryGetPath: "/admin/category",
        categoryPost: "/admin/pandit-category",
        categoryPatch: "/admin/pandit-category",
        reqListPath: "/admin/requirement-request",
        reqIdKey: "requirementPanditRequestId",
        payoutListPath: "/admin/payouts",
        categoryType: 15,
        completedStatus: 3,
      };
    case "camera":
      return {
        base: ep.cameraUrl,
        prefix: "/admin",
        userIdParam: "cameramanId",
        profileIdParam: "cameramanProfileId",
        profileGetPath: "/admin/profile",
        profileUpdatePath: "/admin/update-profile",
        profileUpdateMethod: "PUT" as const,
        categoryGetPath: "/admin/category",
        categoryPost: "/admin/category",
        categoryPatch: "/admin/category",
        reqListPath: "/admin/requirement-request",
        reqIdKey: "requirementRequestId",
        payoutListPath: "/admin/payouts",
        categoryType: 10,
        completedStatus: 3,
      };
    default:
      return null;
  }
}

let apiAuthContext: { userId?: string; token?: string } = {};

export function setApiAuthContext(ctx: { userId?: string; token?: string } | null) {
  apiAuthContext = ctx ?? {};
}

function getServiceHeaders(service: VendorServiceKey, explicitUserId?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const uid = explicitUserId || apiAuthContext.userId;
  if (service === "camera" && uid) {
    headers["x-user-id"] = uid;
    headers["x-cameraman-id"] = uid;
    if (apiAuthContext.token) {
      headers.Authorization = `Bearer ${apiAuthContext.token}`;
    }
  }
  return headers;
}

export function isOrderCompleted(key: VendorServiceKey, status: number): boolean {
  return key === "halwae" || key === "marriage" ? status === 6 : status === 3;
}

export async function fetchVendorProfile(
  service: VendorServiceKey,
  userId: string,
): Promise<VendorProfile | null> {
  const cfg = getServiceConfig(service);
  if (!cfg) return null;
  try {
    const env = await apiFetch<VendorProfile>(
      `${cfg.base}${cfg.profileGetPath}?${cfg.userIdParam}=${encodeURIComponent(userId)}`,
      { headers: getServiceHeaders(service, userId) },
    );
    return env.data ?? null;
  } catch {
    return null;
  }
}

export async function saveVendorProfile(
  service: VendorServiceKey,
  userId: string,
  isUpdate: boolean,
  payload: Record<string, unknown>,
): Promise<VendorProfile> {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("This service onboarding will be available soon on mobile.");
  const path = isUpdate ? cfg.profileUpdatePath : `${cfg.prefix}/create-profile`;
  const env = await apiFetch<VendorProfile>(`${cfg.base}${path}`, {
    method: isUpdate ? cfg.profileUpdateMethod : "POST",
    headers: getServiceHeaders(service, userId),
    body: JSON.stringify({ [cfg.userIdParam]: userId, ...payload }),
  });
  return env.data as VendorProfile;
}

export async function updateCateringCapacity(profileId: string, maxPeopleCapacity: number) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.cateringUrl}/admin/capacity`, {
    method: "PATCH",
    body: JSON.stringify({ cateringManProfileId: profileId, maxPeopleCapacity }),
  });
}

export async function fetchVendorOrders(
  service: VendorServiceKey,
  profileId: string,
): Promise<VendorOrder[]> {
  const cfg = getServiceConfig(service);
  if (!cfg) return [];
  try {
    const env = await apiFetch<VendorOrder[]>(
      `${cfg.base}${cfg.prefix}/orders?${cfg.profileIdParam}=${encodeURIComponent(profileId)}&limit=50`,
      { headers: getServiceHeaders(service) },
    );
    return asArray(env);
  } catch {
    return [];
  }
}

export async function verifyVendorOrder(
  service: VendorServiceKey,
  profileId: string,
  orderId: string,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/orders/${encodeURIComponent(orderId)}/admin-verify`, {
    method: "PATCH",
    headers: getServiceHeaders(service),
    body: JSON.stringify({ [cfg.profileIdParam]: profileId }),
  });
}

export async function recordVendorCashPayment(
  service: VendorServiceKey,
  profileId: string,
  orderId: string,
  amount?: number,
  dueAmount = 0,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/orders/${encodeURIComponent(orderId)}/cash-payment`, {
    method: "POST",
    headers: getServiceHeaders(service),
    body: JSON.stringify({
      [cfg.profileIdParam]: profileId,
      ...(amount && amount > 0 ? { amount, isPartialPayment: amount < dueAmount } : {}),
      remarks: "Collected in cash via Become Vendor app",
    }),
  });
}

export async function markVendorOutForDelivery(
  service: VendorServiceKey,
  profileId: string,
  orderId: string,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/orders/${encodeURIComponent(orderId)}/out-of-delivery`, {
    method: "PATCH",
    headers: getServiceHeaders(service),
    body: JSON.stringify({ [cfg.profileIdParam]: profileId }),
  });
}

export async function startVendorService(
  service: VendorServiceKey,
  profileId: string,
  orderId: string,
  otp: string,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/orders/${encodeURIComponent(orderId)}/start-service`, {
    method: "POST",
    headers: getServiceHeaders(service),
    body: JSON.stringify({ [cfg.profileIdParam]: profileId, otp }),
  });
}

export async function endVendorService(
  service: VendorServiceKey,
  profileId: string,
  orderId: string,
  otp: string,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/orders/${encodeURIComponent(orderId)}/end-service`, {
    method: "POST",
    headers: getServiceHeaders(service),
    body: JSON.stringify({ [cfg.profileIdParam]: profileId, otp }),
  });
}

export async function cancelVendorOrder(
  service: VendorServiceKey,
  profileId: string,
  orderId: string,
  reason = "Cancelled by partner",
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "PATCH",
    headers: getServiceHeaders(service),
    body: JSON.stringify({ [cfg.profileIdParam]: profileId, reason }),
  });
}

export async function fetchVendorRequests(
  service: VendorServiceKey,
  profileId: string,
): Promise<VendorRequestItem[]> {
  const cfg = getServiceConfig(service);
  if (!cfg) return [];
  try {
    const env = await apiFetch<VendorRequestItem[]>(
      `${cfg.base}${cfg.reqListPath}?${cfg.profileIdParam}=${encodeURIComponent(profileId)}&limit=50`,
      { headers: getServiceHeaders(service) },
    );
    return asArray(env);
  } catch {
    return [];
  }
}

export async function updateVendorRequestStatus(
  service: VendorServiceKey,
  profileId: string,
  requestId: string,
  status: 2 | 4,
  cancleReason?: string,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(
    `${cfg.base}${cfg.reqListPath}/${encodeURIComponent(requestId)}/status`,
    {
      method: "PATCH",
      headers: getServiceHeaders(service),
      body: JSON.stringify({
        [cfg.profileIdParam]: profileId,
        status,
        ...(cancleReason ? { cancleReason } : {}),
      }),
    },
  );
}

export async function sendVendorQuote(
  service: VendorServiceKey,
  profileId: string,
  requestId: string,
  input: { title: string; description: string; budget: number },
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/requirement-order-response`, {
    method: "POST",
    headers: getServiceHeaders(service),
    body: JSON.stringify({
      [cfg.profileIdParam]: profileId,
      [cfg.reqIdKey]: requestId,
      ...input,
    }),
  });
}

export async function fetchVendorFinance(
  service: VendorServiceKey,
  profileId: string,
): Promise<{
  balance: VendorBalance | null;
  account: VendorAccount | null;
  payouts: VendorPayout[];
  ledgers: VendorLedger[];
}> {
  const cfg = getServiceConfig(service);
  if (!cfg) return { balance: null, account: null, payouts: [], ledgers: [] };
  const qs = `${cfg.profileIdParam}=${encodeURIComponent(profileId)}`;
  const headers = getServiceHeaders(service);
  const [bRes, aRes, pRes, lRes] = await Promise.allSettled([
    apiFetch<VendorBalance>(`${cfg.base}${cfg.prefix}/balance?${qs}`, { headers }),
    apiFetch<VendorAccount>(`${cfg.base}${cfg.prefix}/account?${qs}`, { headers }),
    apiFetch<VendorPayout[]>(`${cfg.base}${cfg.payoutListPath}?${qs}&limit=30`, { headers }),
    apiFetch<VendorLedger[]>(`${cfg.base}${cfg.prefix}/ledger?${qs}&limit=30`, { headers }),
  ]);
  return {
    balance: bRes.status === "fulfilled" ? (bRes.value.data ?? null) : null,
    account: aRes.status === "fulfilled" ? (aRes.value.data ?? null) : null,
    payouts: pRes.status === "fulfilled" ? asArray(pRes.value) : [],
    ledgers: lRes.status === "fulfilled" ? asArray(lRes.value) : [],
  };
}

export async function saveVendorAccount(
  service: VendorServiceKey,
  profileId: string,
  isUpdate: boolean,
  payload: Record<string, unknown>,
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  await apiFetch(`${cfg.base}${cfg.prefix}/account`, {
    method: isUpdate ? "PATCH" : "POST",
    headers: getServiceHeaders(service),
    body: JSON.stringify({ [cfg.profileIdParam]: profileId, ...payload }),
  });
}

export async function requestVendorPayout(
  service: VendorServiceKey,
  profileId: string,
  amount?: number,
  mode: "BANK" | "UPI" = "BANK",
) {
  const cfg = getServiceConfig(service);
  if (!cfg) throw new Error("Unsupported service.");
  const payload =
    service === "halwae" || service === "marriage"
      ? {
          [cfg.profileIdParam]: profileId,
          ...(amount && amount > 0 ? { requestedAmount: amount } : {}),
          transferMode: mode,
        }
      : {
          [cfg.profileIdParam]: profileId,
          ...(amount && amount > 0 ? { amount } : {}),
          payoutMethod: mode,
        };
  await apiFetch(`${cfg.base}${cfg.prefix}/payout`, {
    method: "POST",
    headers: getServiceHeaders(service),
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminCategoriesForService(service: VendorServiceKey): Promise<AdminCategoryItem[]> {
  const cfg = getServiceConfig(service);
  const ep = getApiEndpoints();
  if (!cfg) return [];
  try {
    const env = await apiFetch<AdminCategoryItem[]>(
      `${ep.adminUrl}/api/admin/v1/category?categoryType=${cfg.categoryType}&limit=100`,
    );
    return Array.isArray(env.data) ? env.data : [];
  } catch {
    return [];
  }
}

export async function fetchVendorCategories(
  service: VendorServiceKey,
  profileId: string,
): Promise<ServiceCategoryMapping[]> {
  const cfg = getServiceConfig(service);
  if (!cfg) return [];
  try {
    const env = await apiFetch<ServiceCategoryMapping[]>(
      `${cfg.base}${cfg.categoryGetPath}?${cfg.profileIdParam}=${encodeURIComponent(profileId)}`,
      { headers: getServiceHeaders(service) },
    );
    return asArray(env);
  } catch {
    return [];
  }
}

export async function addCateringCategory(
  profileId: string,
  categoryId: string,
  description?: string,
) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.cateringUrl}/admin/catering-category`, {
    method: "POST",
    body: JSON.stringify({
      cateringManProfileId: profileId,
      categories: [{ categoryId, description: description || null }],
    }),
  });
}

export async function toggleCateringCategory(profileId: string, id: string, status: boolean) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.cateringUrl}/admin/catering-category/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ cateringManProfileId: profileId, status }),
  });
}

export async function fetchVendorSchedule(
  service: VendorServiceKey,
  profileId: string,
): Promise<{ availabilities: AvailabilitySlot[]; closedDates: ClosedDateItem[] }> {
  const cfg = getServiceConfig(service);
  if (!cfg) return { availabilities: [], closedDates: [] };
  const qs = `${cfg.profileIdParam}=${encodeURIComponent(profileId)}`;
  const headers = getServiceHeaders(service);
  const [aRes, cRes] = await Promise.allSettled([
    apiFetch<AvailabilitySlot[]>(`${cfg.base}${cfg.prefix}/availability?${qs}`, { headers }),
    apiFetch<ClosedDateItem[]>(`${cfg.base}${cfg.prefix}/service-close?${qs}`, { headers }),
  ]);
  return {
    availabilities: aRes.status === "fulfilled" ? asArray(aRes.value) : [],
    closedDates: cRes.status === "fulfilled" ? asArray(cRes.value) : [],
  };
}

export async function saveCateringAvailability(
  profileId: string,
  startTime: string,
  endTime: string,
  id?: string,
) {
  const ep = getApiEndpoints();
  if (id) {
    await apiFetch(`${ep.cateringUrl}/admin/availability/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ cateringManProfileId: profileId, startTime, endTime }),
    });
  } else {
    await apiFetch(`${ep.cateringUrl}/admin/availability`, {
      method: "POST",
      body: JSON.stringify({ cateringManProfileId: profileId, startTime, endTime }),
    });
  }
}

export async function addCateringClosedDate(profileId: string, closeDate: string, reason?: string) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.cateringUrl}/admin/service-close`, {
    method: "POST",
    body: JSON.stringify({ cateringManProfileId: profileId, closeDate, reason: reason || null }),
  });
}

export async function deleteCateringClosedDate(profileId: string, id: string) {
  const ep = getApiEndpoints();
  await apiFetch(
    `${ep.cateringUrl}/admin/service-close/${encodeURIComponent(id)}?cateringManProfileId=${encodeURIComponent(profileId)}`,
    { method: "DELETE" },
  );
}

// ── Marriage Venue helpers (port 3090) ───────────────────────────────────────
export interface MarriageVisitItem {
  id: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  visitStatus: number; // 1=SCHEDULED, 2=READY, 3=IN_PROGRESS, 4=COMPLETED, 5=CANCELLED
  visitRemarks?: string | null;
}

export async function fetchMarriageVenueTypes(): Promise<AdminCategoryItem[]> {
  const ep = getApiEndpoints();
  try {
    const env = await apiFetch<AdminCategoryItem[]>(
      `${ep.adminUrl}/api/admin/v1/category?categoryType=${ep.marriageVenueTypeCategoryType}&limit=100`,
    );
    return Array.isArray(env.data) ? env.data : [];
  } catch {
    return [];
  }
}

export async function updateMarriageCapacityPricing(
  profileId: string,
  payload: {
    maxPeopleCapacity?: number;
    parkingCapacity?: number;
    roomsCount?: number;
    minPrice?: number;
    maxPrice?: number;
  },
) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/capacity-pricing`, {
    method: "PATCH",
    body: JSON.stringify({ venueManProfileId: profileId, ...payload }),
  });
}

export async function addMarriageEventType(
  profileId: string,
  categoryId: string,
  description?: string,
) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/event-types`, {
    method: "POST",
    body: JSON.stringify({
      venueManProfileId: profileId,
      eventTypes: [{ categoryId, description: description || null }],
    }),
  });
}

export async function toggleMarriageEventType(profileId: string, id: string, status: boolean) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/event-types/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ venueManProfileId: profileId, status }),
  });
}

export async function saveMarriageAvailability(
  profileId: string,
  startTime: string,
  endTime: string,
  id?: string,
) {
  const ep = getApiEndpoints();
  if (id) {
    await apiFetch(`${ep.marriageUrl}/admin/availability/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ venueManProfileId: profileId, startTime, endTime }),
    });
  } else {
    await apiFetch(`${ep.marriageUrl}/admin/availability`, {
      method: "POST",
      body: JSON.stringify({ venueManProfileId: profileId, startTime, endTime }),
    });
  }
}

export async function addMarriageClosedDate(profileId: string, closeDate: string, reason?: string) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/service-close`, {
    method: "POST",
    body: JSON.stringify({ venueManProfileId: profileId, closeDate, reason: reason || null }),
  });
}

export async function deleteMarriageClosedDate(profileId: string, id: string) {
  const ep = getApiEndpoints();
  await apiFetch(
    `${ep.marriageUrl}/admin/service-close/${encodeURIComponent(id)}?venueManProfileId=${encodeURIComponent(profileId)}`,
    { method: "DELETE" },
  );
}

export async function fetchMarriageVisits(profileId: string): Promise<MarriageVisitItem[]> {
  const ep = getApiEndpoints();
  try {
    const env = await apiFetch<MarriageVisitItem[]>(
      `${ep.marriageUrl}/admin/visits?venueManProfileId=${encodeURIComponent(profileId)}&limit=50`,
    );
    return asArray(env);
  } catch {
    return [];
  }
}

export async function verifyMarriageVisitOtp(profileId: string, visitId: string, visitOtp: string) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/visits/${encodeURIComponent(visitId)}/verify-otp`, {
    method: "POST",
    body: JSON.stringify({ venueManProfileId: profileId, visitOtp }),
  });
}

export async function endMarriageVisit(profileId: string, visitId: string, visitRemarks?: string) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/visits/${encodeURIComponent(visitId)}/end`, {
    method: "PATCH",
    body: JSON.stringify({ venueManProfileId: profileId, visitRemarks: visitRemarks || null }),
  });
}

export async function cancelMarriageVisitVendor(profileId: string, visitId: string, cancleReason: string) {
  const ep = getApiEndpoints();
  await apiFetch(`${ep.marriageUrl}/admin/visits/${encodeURIComponent(visitId)}/cancel`, {
    method: "PATCH",
    body: JSON.stringify({ venueManProfileId: profileId, cancleBy: 2, cancleReason }),
  });
}
