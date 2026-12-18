import "server-only";
import type { AdminApi, LoginResult, Overview, TranslationTerm } from "./types";

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

/** The path for the hosting log: no query string (search words, scanned codes) and no control characters. */
const logPath = (path: string) => path.split("?")[0].replace(/\n|\r/g, "").replace(/[^\w/.-]/g, "_").slice(0, 120);
const logCode = (code: unknown) => String(code ?? "").replace(/\n|\r/g, "").replace(/[^\w]/g, "").slice(0, 40);

async function call<R>(path: string, init: RequestInit & { token?: string } = {}): Promise<R> {
  const { token, headers, ...rest } = init;
  const method = rest.method ?? "GET";
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
  }).catch((e: unknown) => {
    // Visible in the hosting logs; never contains request data.
    console.error("API %s %s unreachable: %s", method, logPath(path), (e as Error).name);
    throw e;
  });
  if (!res.ok) {
    // Keep the API's own error code/message so the dashboard can explain what was refused.
    const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; details?: unknown } } | null;
    if (method !== "GET") console.error("API %s %s -> %d %s", method, logPath(path), res.status, logCode(body?.error?.code));
    throw Object.assign(new Error(body?.error?.message ?? `API ${res.status} on ${path}`), { status: res.status, code: body?.error?.code, details: body?.error?.details });
  }
  return (await res.json()) as R;
}

const rangeQuery = (r: { from?: string; to?: string }, locale?: string) => {
  const q = new URLSearchParams();
  if (locale) q.set("locale", locale);
  if (r.from) q.set("from", r.from);
  if (r.to) q.set("to", r.to);
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const realApi: AdminApi = {
  async login(email, password) {
    try {
      const r = await call<LoginResult>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      return r.user.role === "admin" ? r : "forbidden";
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401 || status === 400 || status === 422) return "invalid";
      if (status === 403) return "forbidden";
      if (status === 429) return "limited";
      throw e;
    }
  },
  forgotPassword: async (email, locale) => void (await call("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email, locale: locale === "fr" ? "fr" : "ar", app: "admin" }) })),
  resetPassword: (accessToken, password) => call("/auth/reset-password", { method: "POST", body: JSON.stringify({ accessToken, password }) }),
  getOverview: (token, locale, include) =>
    call<Overview>(`/admin/stats/overview?locale=${locale}${include === undefined ? "" : `&include=${encodeURIComponent(include)}`}`, { token }),
  getTopProducts: (token, locale) => call(`/admin/stats/top-products?locale=${locale}`, { token }),
  getLowStockProducts: (token, locale) => call(`/admin/stats/low-stock?locale=${locale}`, { token }),
  getStockLeft: (token, productId) => call(`/admin/stats/low-stock/${encodeURIComponent(productId)}`, { token }),

  listOrders: (token, f, locale) => {
    const q = new URLSearchParams({ locale });
    if (f.status) q.set("status", f.status);
    if (f.q) q.set("q", f.q);
    if (f.limit) q.set("limit", String(f.limit));
    if (f.offset) q.set("offset", String(f.offset));
    return call(`/admin/orders?${q}`, { token });
  },
  getOrder: (token, id, locale) => call(`/admin/orders/${id}?locale=${locale}`, { token }),
  confirmOrder: (token, id, input, locale) => call(`/admin/orders/${id}/confirm?locale=${locale}`, { token, method: "POST", body: JSON.stringify(input) }),
  deleteOrder: (token, id) => call(`/admin/orders/${id}`, { token, method: "DELETE" }),
  listStoreSales: (token, date, locale) => call(`/admin/store-sales?locale=${locale}${date ? `&date=${date}` : ""}`, { token }),
  addStoreSale: (token, input, locale) => call(`/admin/store-sales?locale=${locale}`, { token, method: "POST", body: JSON.stringify(input) }),
  deleteStoreSale: (token, id) => call(`/admin/store-sales/${id}`, { token, method: "DELETE" }),
  listReviews: (token, query, locale) => {
    const u = new URLSearchParams({ locale, limit: String(query.limit ?? 30), offset: String(query.offset ?? 0) });
    if (query.status) u.set("status", query.status);
    return call(`/admin/reviews?${u}`, { token });
  },
  updateReview: (token, id, input, locale) => call(`/admin/reviews/${id}?locale=${locale}`, { token, method: "PUT", body: JSON.stringify(input) }),
  deleteReview: async (token, id) => void (await call(`/admin/reviews/${id}`, { token, method: "DELETE" })),
  getReviewSettings: (token) => call("/admin/reviews-settings", { token }),
  saveReviewSettings: async (token, input) => void (await call("/admin/reviews-settings", { token, method: "PUT", body: JSON.stringify(input) })),
  listStockAlerts: (token, locale) => call(`/admin/stock-alerts?locale=${locale}`, { token }),
  markStockAlertsNotified: async (token, ids) => (await call<{ updated: number }>("/admin/stock-alerts/notified", { token, method: "POST", body: JSON.stringify({ ids }) })).updated,
  deleteStockAlerts: async (token, ids) => (await call<{ deleted: number }>("/admin/stock-alerts/delete", { token, method: "POST", body: JSON.stringify({ ids }) })).deleted,
  setOrderStatus: (token, id, status, locale) => call(`/admin/orders/${id}/status?locale=${locale}`, { token, method: "POST", body: JSON.stringify({ status }) }),
  getEvents: (token) => call("/admin/events", { token }),
  markEventsRead: async (token) => void (await call("/admin/events/read", { token, method: "POST" })),

  listProducts: (token, f, locale) => {
    const q = new URLSearchParams({ locale });
    if (f.q) q.set("q", f.q);
    if (f.status) q.set("status", f.status);
    if (f.categoryId) q.set("categoryId", f.categoryId);
    if (f.ownerId) q.set("ownerId", f.ownerId);
    if (f.limit) q.set("limit", String(f.limit));
    if (f.offset) q.set("offset", String(f.offset));
    return call(`/admin/products?${q}`, { token });
  },
  getProduct: (token, id) => call(`/admin/products/${id}`, { token }),
  saveProduct: (token, id, input) => call(id ? `/admin/products/${id}` : "/admin/products", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteProduct: async (token, id) => void (await call(`/admin/products/${id}`, { token, method: "DELETE" })),
  publishProducts: async (token, ids, isPublished) => (await call<{ updated: number }>("/admin/products/publish", { token, method: "POST", body: JSON.stringify({ ids, isPublished }) })).updated,
  setAudience: async (token, ids, audience) => (await call<{ updated: number }>("/admin/products/audience", { token, method: "POST", body: JSON.stringify({ ids, audience }) })).updated,
  getMenPage: (token) => call("/admin/men-page", { token }),
  saveMenPage: async (token, input) => void (await call("/admin/men-page", { token, method: "PUT", body: JSON.stringify(input) })),
  getKidsPage: (token) => call("/admin/kids-page", { token }),
  saveKidsPage: async (token, input) => void (await call("/admin/kids-page", { token, method: "PUT", body: JSON.stringify(input) })),
  getWomenPage: (token) => call("/admin/women-page", { token }),
  saveWomenPage: async (token, input) => void (await call("/admin/women-page", { token, method: "PUT", body: JSON.stringify(input) })),
  listCategories: (token) => call("/admin/categories", { token }),
  saveCategory: (token, id, input) => call(id ? `/admin/categories/${id}` : "/admin/categories", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteCategory: async (token, id) => void (await call(`/admin/categories/${id}`, { token, method: "DELETE" })),
  moveCategory: async (token, id, direction) => void (await call(`/admin/categories/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),
  listCollections: (token) => call("/admin/collections", { token }),
  saveCollection: (token, id, input) => call(id ? `/admin/collections/${id}` : "/admin/collections", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteCollection: async (token, id) => void (await call(`/admin/collections/${id}`, { token, method: "DELETE" })),
  moveCollection: async (token, id, direction) => void (await call(`/admin/collections/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),
  listVariants: (token, f, locale) => {
    const q = new URLSearchParams({ locale });
    if (f.q) q.set("q", f.q);
    if (f.lowStock) q.set("lowStock", "true");
    if (f.productId) q.set("productId", f.productId);
    if (f.categoryId) q.set("categoryId", f.categoryId);
    if (f.withoutBarcode) q.set("withoutBarcode", "true");
    if (f.limit) q.set("limit", String(f.limit));
    if (f.offset) q.set("offset", String(f.offset));
    return call(`/admin/variants?${q}`, { token });
  },
  bulkUpdateVariants: async (token, updates) => (await call<{ updated: number }>("/admin/variants/bulk", { token, method: "POST", body: JSON.stringify({ updates }) })).updated,
  lookupCode: async (token, code, locale) => {
    try {
      return await call(`/admin/variants/lookup?${new URLSearchParams({ code, locale })}`, { token });
    } catch (e) {
      if ((e as { status?: number }).status === 404) return null;
      throw e;
    }
  },
  receiveStock: (token, items) => call("/admin/variants/receive", { token, method: "POST", body: JSON.stringify({ items }) }),
  setBarcode: (token, id, barcode, locale) => call(`/admin/variants/${encodeURIComponent(id)}/barcode?${new URLSearchParams({ locale })}`, { token, method: "PUT", body: JSON.stringify({ barcode }) }),
  assignBarcodes: (token, variantIds) => call("/admin/variants/barcodes", { token, method: "POST", body: JSON.stringify({ variantIds }) }),
  countStock: (token, items) => call("/admin/variants/count", { token, method: "POST", body: JSON.stringify({ items }) }),

  listTerms: async (token) => ((await call("/admin/translation-terms", { token })) as { items: TranslationTerm[] }).items,
  learnTerm: (token, term) => call("/admin/translation-terms", { token, method: "POST", body: JSON.stringify(term) }),
  updateTerm: (token, id, term) => call(`/admin/translation-terms/${encodeURIComponent(id)}`, { token, method: "PUT", body: JSON.stringify(term) }),
  deleteTerm: async (token, id) => void (await call(`/admin/translation-terms/${encodeURIComponent(id)}`, { token, method: "DELETE" })),

  getPushInfo: (token) => call("/admin/push", { token }),
  subscribePush: async (token, sub) => {
    await call("/admin/push/subscriptions", { token, method: "POST", body: JSON.stringify(sub) });
  },
  unsubscribePush: async (token, endpoint) => {
    await call("/admin/push/unsubscribe", { token, method: "POST", body: JSON.stringify({ endpoint }) });
  },
  testPush: (token) => call("/admin/push/test", { token, method: "POST" }),

  getShipping: (token) => call("/admin/shipping", { token }),
  updateWilayas: async (token, updates) => (await call<{ updated: number }>("/admin/shipping/wilayas", { token, method: "PUT", body: JSON.stringify({ updates }) })).updated,
  getDelivery: (token) => call("/admin/delivery", { token }),
  setTrackingUrls: (token, urls) => call("/admin/delivery", { token, method: "PUT", body: JSON.stringify({ trackingUrls: urls }) }),
  setCustomCompanies: (token, names) => call("/admin/delivery", { token, method: "PUT", body: JSON.stringify({ customCompanies: names }) }),
  getStoreBrand: (token) => call("/admin/brand", { token }),
  saveStoreBrand: async (token, input) => void (await call("/admin/brand", { token, method: "PUT", body: JSON.stringify(input) })),
  setDelivery: (token, provider) => call("/admin/delivery", { token, method: "PUT", body: JSON.stringify({ provider }) }),
  importRates: (token, target) => call("/admin/shipping/import-rates", { token, method: "POST", body: JSON.stringify({ target }) }),
  setAutoRates: (token, autoRates) => call("/admin/delivery", { token, method: "PUT", body: JSON.stringify({ autoRates }) }),
  refreshTracking: async (token, id) => (await call<{ deliveryStatus: string }>(`/admin/orders/${id}/refresh-tracking`, { token, method: "POST" })).deliveryStatus,
  setFreeShipping: async (token, over) => void (await call("/admin/shipping/rules", { token, method: "PUT", body: JSON.stringify({ freeShippingOver: over }) })),
  getProfit: (token, r, locale) => call(`/admin/profit${rangeQuery(r, locale)}`, { token }),
  getAnalytics: (token, r, locale) => call(`/admin/analytics${rangeQuery(r, locale)}`, { token }),
  listAdmins: (token) => call("/admin/admins", { token }),
  inviteAdmin: (token, email, role, permissions, password, ownProductsOnly) => call("/admin/admins", { token, method: "POST", body: JSON.stringify({ email, role, permissions, password, ownProductsOnly }) }),
  setAdminPassword: async (token, id, password) => void (await call(`/admin/admins/${encodeURIComponent(id)}/password`, { token, method: "PUT", body: JSON.stringify({ password }) })),
  setAdminAccess: (token, id, role, permissions, ownProductsOnly) => call(`/admin/admins/${encodeURIComponent(id)}/access`, { token, method: "PUT", body: JSON.stringify({ role, permissions, ownProductsOnly }) }),
  listProductOwners: (token) => call("/admin/product-owners", { token }),
  getMe: (token) => call("/admin/me", { token }),
  removeAdmin: async (token, id) => void (await call(`/admin/admins/${encodeURIComponent(id)}`, { token, method: "DELETE" })),
  listCustomers: (token, f) => {
    const q = new URLSearchParams();
    if (f.q) q.set("q", f.q);
    if (f.sort) q.set("sort", f.sort);
    if (f.limit) q.set("limit", String(f.limit));
    if (f.offset) q.set("offset", String(f.offset));
    return call(`/admin/customers?${q}`, { token });
  },
  listBuyers: (token, kind, offset = 0) => call(`/admin/buyers?kind=${kind}&limit=30&offset=${offset}`, { token }),
  getCustomer: (token, id) => call(`/admin/customers/${id}`, { token }),
  deleteCustomer: (token, id) => call(`/admin/customers/${id}`, { token, method: "DELETE" }),
  saveCustomerNote: async (token, id, note) => void (await call(`/admin/customers/${id}/note`, { token, method: "PUT", body: JSON.stringify({ note }) })),
  getAds: (token, r) => call(`/admin/ads${rangeQuery(r)}`, { token }),
  listExpenses: (token, r) => call(`/admin/expenses${rangeQuery(r)}`, { token }),
  saveExpense: (token, id, input) => call(id ? `/admin/expenses/${id}` : "/admin/expenses", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteExpense: async (token, id) => void (await call(`/admin/expenses/${id}`, { token, method: "DELETE" })),
  getProfitSettings: (token) => call("/admin/profit-settings", { token }),
  saveProfitSettings: async (token, input) => void (await call("/admin/profit-settings", { token, method: "PUT", body: JSON.stringify(input) })),
  listDiscountCodes: (token) => call("/admin/discount-codes", { token }),
  saveDiscountCode: (token, id, input) => call(id ? `/admin/discount-codes/${id}` : "/admin/discount-codes", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteDiscountCode: async (token, id) => void (await call(`/admin/discount-codes/${id}`, { token, method: "DELETE" })),
  listSizeGuides: (token) => call("/admin/size-guides", { token }),
  saveSizeGuide: (token, id, input) => call(id ? `/admin/size-guides/${id}` : "/admin/size-guides", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteSizeGuide: async (token, id) => void (await call(`/admin/size-guides/${id}`, { token, method: "DELETE" })),
  moveSizeGuide: async (token, id, direction) => void (await call(`/admin/size-guides/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),
  getTracking: (token) => call("/admin/tracking", { token }),
  saveTracking: (token, input) => call("/admin/tracking", { token, method: "PUT", body: JSON.stringify(input) }),
  testTracking: (token, platform) => call("/admin/tracking/test", { token, method: "POST", body: JSON.stringify({ platform }) }),
  listPages: (token) => call("/admin/pages", { token }),
  savePage: (token, slug, input) => call(`/admin/pages/${slug}`, { token, method: "PUT", body: JSON.stringify(input) }),
  getWhatsappMessages: (token) => call("/admin/whatsapp-messages", { token }),
  saveWhatsappMessages: async (token, input) => void (await call("/admin/whatsapp-messages", { token, method: "PUT", body: JSON.stringify(input) })),
  getOrderSettings: (token) => call("/admin/order-settings", { token }),
  saveOrderSettings: (token, input) => call("/admin/order-settings", { token, method: "PUT", body: JSON.stringify(input) }),
  getStoreInfo: (token) => call("/admin/store-info", { token }),
  saveStoreInfo: async (token, input) => void (await call("/admin/store-info", { token, method: "PUT", body: JSON.stringify(input) })),
  getWhyUs: (token) => call("/admin/why-us", { token }),
  saveWhyUs: async (token, input) => void (await call("/admin/why-us", { token, method: "PUT", body: JSON.stringify(input) })),
  listHomeCards: (token) => call("/admin/home-cards", { token }),
  saveHomeCard: (token, id, input) => call(id ? `/admin/home-cards/${id}` : "/admin/home-cards", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteHomeCard: async (token, id) => void (await call(`/admin/home-cards/${id}`, { token, method: "DELETE" })),
  moveHomeCard: async (token, id, direction) => void (await call(`/admin/home-cards/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),
  listLooks: (token) => call("/admin/looks", { token }),
  saveLook: (token, id, input) => call(id ? `/admin/looks/${id}` : "/admin/looks", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteLook: async (token, id) => void (await call(`/admin/looks/${id}`, { token, method: "DELETE" })),
  moveLook: async (token, id, direction) => void (await call(`/admin/looks/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),
  getNewsletter: (token) => call("/admin/newsletter", { token }),
  saveNewsletter: async (token, input) => void (await call("/admin/newsletter", { token, method: "PUT", body: JSON.stringify(input) })),
  listSubscribers: (token) => call("/admin/newsletter/subscribers", { token }),
  deleteSubscriber: async (token, id) => void (await call(`/admin/newsletter/subscribers/${id}`, { token, method: "DELETE" })),
  listSlides: (token) => call("/admin/slides", { token }),
  saveSlide: (token, id, input) => call(id ? `/admin/slides/${id}` : "/admin/slides", { token, method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  deleteSlide: async (token, id) => void (await call(`/admin/slides/${id}`, { token, method: "DELETE" })),
  moveSlide: async (token, id, direction) => void (await call(`/admin/slides/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),

  listBrands: (token) => call("/admin/brands", { token }),
  saveBrand: (token, b) =>
    b.id ? call(`/admin/brands/${b.id}`, { token, method: "PUT", body: JSON.stringify(b) }) : call("/admin/brands", { token, method: "POST", body: JSON.stringify(b) }),
  deleteBrand: async (token, id) => void (await call(`/admin/brands/${id}`, { token, method: "DELETE" })),
  moveBrand: async (token, id, direction) => void (await call(`/admin/brands/${id}/move`, { token, method: "POST", body: JSON.stringify({ direction }) })),
  getBrandsStrip: (token) => call("/admin/brands-strip", { token }),
  saveBrandsStrip: async (token, s) => void (await call("/admin/brands-strip", { token, method: "PUT", body: JSON.stringify(s) })),

  listOffers: (token) => call("/admin/offers", { token }),
  saveOffer: (token, o) =>
    o.id ? call(`/admin/offers/${o.id}`, { token, method: "PUT", body: JSON.stringify(o) }) : call("/admin/offers", { token, method: "POST", body: JSON.stringify(o) }),
  deleteOffer: async (token, id) => void (await call(`/admin/offers/${id}`, { token, method: "DELETE" })),

  getSalePage: (token) => call("/admin/sale-page", { token }),
  saveSalePage: async (token, s) => void (await call("/admin/sale-page", { token, method: "PUT", body: JSON.stringify(s) })),

  getSiteContent: (token) => call("/admin/site", { token }),
  saveSiteContent: async (token, c) => void (await call("/admin/site", { token, method: "PUT", body: JSON.stringify(c) })),

  async uploadImage(token, file) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${BASE}/admin/uploads`, { method: "POST", body: form, headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    return ((await res.json()) as { url: string }).url;
  },
};
