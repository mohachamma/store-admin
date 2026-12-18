/**
 * API types come from store-api's OpenAPI document (`npm run gen:api` → ./schema.d.ts).
 * Never hand-write API shapes: re-export the generated ones.
 */
import type { components } from "./schema";

type S = components["schemas"];

/** A translatable text: Arabic is required, French/English fall back to it when empty. */
export type I18n = S["OptionalI18n"];
export type AdminBrand = S["AdminBrand"];
export type BrandInput = Omit<AdminBrand, "id"> & { id?: string };
export type BrandsStripSettings = S["BrandsStripSettings"];
export type AdminOffer = S["AdminOffer"];
export type OfferInput = Omit<AdminOffer, "id"> & { id?: string };
export type SiteContent = S["SiteContent"];
export type SalePageSettings = S["SalePageSettings"];
export type LoginResult = S["LoginResult"];

export type Overview = S["AdminOverview"];
export type StoreSale = S["StoreSale"];
export type StoreSaleDay = S["StoreSaleDay"];
export type StoreSaleInput = S["StoreSaleInput"];
export type StockAlertList = S["StockAlertList"];
export type StockAlertGroup = S["StockAlertGroup"];
export type AdminReview = S["AdminReview"];
export type AdminReviewList = S["AdminReviewList"];
export type ReviewSettings = S["ReviewSettings"];
export type ReviewStatus = AdminReview["status"];
export type TopProduct = S["AdminTopProduct"];
export type LowStockProduct = S["AdminLowStockProduct"];
export type StockLeft = S["AdminStockLeft"];
export type AdminOrderRow = S["AdminOrderRow"];
export type AdminOrderList = S["AdminOrderList"];
export type AdminOrderDetail = S["AdminOrderDetail"];
export type AdminEvents = S["AdminEvents"];
export type OrderStatus = AdminOrderRow["status"];

export type AdminProduct = S["AdminProduct"];
export type AdminProductRow = S["AdminProductRow"];
export type AdminProductList = S["AdminProductList"];
export type ProductInput = S["ProductInput"];
export type VariantInput = S["VariantInput"];
export type AdminCategory = S["AdminCategory"];
export type CategoryInput = S["CategoryInput"];
export type AdminCollection = S["AdminCollection"];
export type CollectionInput = S["CollectionInput"];
export type AdminVariantRow = S["AdminVariantRow"];
export type AdminVariantList = S["AdminVariantList"];
export type ReceiveResult = S["ReceiveResult"];
export type StockCountResult = S["StockCountResult"];
export type PushInfo = S["PushInfo"];
export type TranslationTerm = S["TranslationTerm"];
export type TranslationTermInput = { ar: string; fr: string; en: string };
export type PushSubscriptionInput = S["PushSubscriptionInput"];
export type BarcodeAssignResult = S["BarcodeAssignResult"];

export type AdminShipping = S["AdminShipping"];
export type AdminWilaya = S["AdminWilaya"];
export type AdminMe = S["AdminMe"];
export type AdminRole = S["AdminRole"];
export type AdminPermission = S["AdminPermission"];
export type AdminDiscountCode = S["AdminDiscountCode"];
export type AdminSizeGuide = S["AdminSizeGuide"];
export type SizeGuideInput = S["SizeGuideInput"];
export type MeasureKey = SizeGuideInput["columns"][number]["key"];
export type AdminTracking = S["AdminTracking"];
export type TrackingInput = S["TrackingInput"];
export type TrackingTestResult = S["TrackingTestResult"];
export type DiscountCodeInput = S["DiscountCodeInput"];
export type AdminSlide = S["AdminSlide"];
export type AdminDelivery = S["AdminDelivery"];
export type ImportRatesResult = S["ImportRatesResult"];
export type RatesTarget = "fees" | "costs" | "both";
export type StoreBrandSettings = S["BrandSettings"];
export type AdminWhyUs = S["AdminWhyUs"];
export type AdminWomenPage = S["AdminWomenPage"];
export type AdminMenPage = S["AdminMenPage"];
export type AdminKidsPage = S["AdminKidsPage"];
/** Who a product is for: women / men / unisex (both) / boys / girls / kids (boys + girls). */
export type Audience = S["AdminProduct"]["audience"];
export type AdminInfoPage = S["AdminInfoPage"];
export type InfoPageInput = S["InfoPageInput"];
export type AdminStoreInfo = S["AdminStoreInfo"];
export type AdminHomeCard = S["AdminHomeCard"];
export type HomeCardInput = S["HomeCardInput"];
export type AdminLook = S["AdminLook"];
export type LookInput = S["LookInput"];
export type AdminNewsletter = S["AdminNewsletter"];
export type NewsletterSubscribers = S["NewsletterSubscribers"];
export type SlideInput = S["SlideInput"];
export type WhatsappMessages = S["WhatsappMessages"];
export type OrderSettings = S["OrderSettings"];
export type AdsReport = S["AdsReport"];
export type TeamMember = S["TeamMember"];
export type ProductOwner = S["ProductOwner"];
export type AdminBuyer = S["AdminBuyer"];
export type AdminBuyerList = S["AdminBuyerList"];
export type BuyerRisk = NonNullable<S["AdminOrderRow"]["buyerRisk"]>;
export type AdminCustomerRow = S["AdminCustomerRow"];
export type AdminCustomerList = S["AdminCustomerList"];
export type AdminCustomerDetail = S["AdminCustomerDetail"];
export interface CustomerFilters {
  q?: string;
  sort?: "spent" | "recent" | "orders" | "new";
  limit?: number;
  offset?: number;
}
export type ProfitReport = S["ProfitReport"];
export type AnalyticsReport = S["AnalyticsReport"];
export type Expense = S["Expense"];
export type ExpenseInput = S["ExpenseInput"];
export type ExpenseCategory = Expense["category"];
export type ProfitSettings = S["ProfitSettings"];
export interface DateRange {
  from?: string;
  to?: string;
}
export interface WilayaUpdate {
  code: number;
  homeFee?: number;
  deskFee?: number;
  homeCost?: number;
  deskCost?: number;
  active?: boolean;
}

export interface ProductFilters {
  q?: string;
  status?: "published" | "draft";
  categoryId?: string;
  /** A team member's id, or "none" for products without a person in charge. */
  ownerId?: string;
  limit?: number;
  offset?: number;
}
export interface VariantFilters {
  q?: string;
  lowStock?: boolean;
  productId?: string;
  categoryId?: string;
  withoutBarcode?: boolean;
  limit?: number;
  offset?: number;
}
export interface BulkVariantUpdate {
  variantId: string;
  price?: number;
  compareAtPrice?: number | null;
  stock?: number;
  costPrice?: number | null;
}

export interface OrderFilters {
  status?: OrderStatus;
  /** Order number or tracking number. */
  q?: string;
  limit?: number;
  offset?: number;
}

export interface AdminApi {
  login(email: string, password: string): Promise<LoginResult | "invalid" | "forbidden" | "limited">;
  /** Emails a reset link opening /reset-password (same answer for unknown emails; throws on 429). */
  forgotPassword(email: string, locale: string): Promise<void>;
  /** New password with the recovery session from the link; returns the account's email. */
  resetPassword(accessToken: string, password: string): Promise<{ email: string }>;
  /** `include` = comma list of `topProducts`, `lowStock` to compute; "" = neither (they come back empty). */
  getOverview(token: string, locale: string, include?: string): Promise<Overview>;
  /** Best sellers of the last 30 days (loaded only when the section is opened). */
  getTopProducts(token: string, locale: string): Promise<TopProduct[]>;
  /** One row per product that has a size/color at 3 pieces or fewer. */
  getLowStockProducts(token: string, locale: string): Promise<LowStockProduct[]>;
  /** Stock left of one product, per color and size. */
  getStockLeft(token: string, productId: string): Promise<StockLeft[]>;

  listOrders(token: string, filters: OrderFilters, locale: string): Promise<AdminOrderList>;
  getOrder(token: string, id: string, locale: string): Promise<AdminOrderDetail>;
  /** Stores the tracking number and erases the customer's personal data. */
  confirmOrder(token: string, id: string, input: { company: string; trackingNumber?: string }, locale: string): Promise<AdminOrderDetail>;
  setOrderStatus(token: string, id: string, status: "shipped" | "delivered" | "returned" | "cancelled", locale: string): Promise<AdminOrderDetail>;
  deleteOrder(token: string, id: string): Promise<{ ok: true; stockRestored: boolean }>;

  /** Sales made in the physical shop for one day (YYYY-MM-DD, default today in Algeria). */
  listStoreSales(token: string, date: string | undefined, locale: string): Promise<StoreSaleDay>;
  /** Records a shop sale and takes the pieces out of stock (409 when not enough). */
  addStoreSale(token: string, input: StoreSaleInput, locale: string): Promise<StoreSale>;
  /** Removes a shop sale; the pieces go back to stock. */
  deleteStoreSale(token: string, id: string): Promise<{ ok: true; stockRestored: boolean }>;

  /** Customers waiting for sold-out sizes ("tell me when it is back"), grouped by size, back-in-stock first. */
  listStockAlerts(token: string, locale: string): Promise<StockAlertList>;
  /** Marks requests as told on WhatsApp: their phone numbers are erased. */
  markStockAlertsNotified(token: string, ids: string[]): Promise<number>;
  deleteStockAlerts(token: string, ids: string[]): Promise<number>;

  /** Verified reviews (from delivered orders): to approve, published, hidden. */
  listReviews(token: string, query: { status?: ReviewStatus; limit?: number; offset?: number }, locale: string): Promise<AdminReviewList>;
  /** Publish / hide and/or answer publicly (reply null removes the answer). */
  updateReview(token: string, id: string, input: { status?: "published" | "hidden"; reply?: string | null }, locale: string): Promise<AdminReview>;
  deleteReview(token: string, id: string): Promise<void>;
  getReviewSettings(token: string): Promise<ReviewSettings>;
  saveReviewSettings(token: string, input: ReviewSettings): Promise<void>;
  listProducts(token: string, filters: ProductFilters, locale: string): Promise<AdminProductList>;
  getProduct(token: string, id: string): Promise<AdminProduct>;
  /** id = null creates; otherwise edits (images and variants are synchronised with the given lists). */
  saveProduct(token: string, id: string | null, input: ProductInput): Promise<AdminProduct>;
  deleteProduct(token: string, id: string): Promise<void>;
  publishProducts(token: string, ids: string[], isPublished: boolean): Promise<number>;
  setAudience(token: string, ids: string[], audience: Audience): Promise<number>;
  getWomenPage(token: string): Promise<AdminWomenPage>;
  saveWomenPage(token: string, input: AdminWomenPage): Promise<void>;
  getMenPage(token: string): Promise<AdminMenPage>;
  saveMenPage(token: string, input: AdminMenPage): Promise<void>;
  getKidsPage(token: string): Promise<AdminKidsPage>;
  saveKidsPage(token: string, input: AdminKidsPage): Promise<void>;
  listCategories(token: string): Promise<AdminCategory[]>;
  saveCategory(token: string, id: string | null, input: CategoryInput): Promise<AdminCategory>;
  deleteCategory(token: string, id: string): Promise<void>;
  moveCategory(token: string, id: string, direction: -1 | 1): Promise<void>;
  listCollections(token: string): Promise<AdminCollection[]>;
  saveCollection(token: string, id: string | null, input: CollectionInput): Promise<AdminCollection>;
  deleteCollection(token: string, id: string): Promise<void>;
  moveCollection(token: string, id: string, direction: -1 | 1): Promise<void>;
  listVariants(token: string, filters: VariantFilters, locale: string): Promise<AdminVariantList>;
  bulkUpdateVariants(token: string, updates: BulkVariantUpdate[]): Promise<number>;
  /** The variant whose label carries this code (barcode, then SKU); null when no product has it. */
  lookupCode(token: string, code: string, locale: string): Promise<AdminVariantRow | null>;
  /** Goods received: adds the quantities to the stock (all or nothing). */
  receiveStock(token: string, items: { variantId: string; quantity: number }[]): Promise<ReceiveResult>;
  /** Links a code to one variant (null removes it). */
  setBarcode(token: string, variantId: string, barcode: string | null, locale: string): Promise<AdminVariantRow>;
  /** Gives the store's own EAN-13 codes to the variants that have none (labels). */
  assignBarcodes(token: string, variantIds: string[]): Promise<BarcodeAssignResult>;
  /** Stock count: the stock of each variant moves by (counted − expected). All or nothing. */
  countStock(token: string, items: { variantId: string; expected: number; counted: number }[]): Promise<StockCountResult>;

  /** Translations the name fields learned (Arabic name → French / English). */
  listTerms(token: string): Promise<TranslationTerm[]>;
  /** Learn: the same Arabic name in any spelling updates the saved one; an empty fr/en keeps the saved one. */
  learnTerm(token: string, term: TranslationTermInput): Promise<TranslationTerm>;
  updateTerm(token: string, id: string, term: TranslationTermInput): Promise<TranslationTerm>;
  deleteTerm(token: string, id: string): Promise<void>;

  /** New-order notifications on this device (Web Push). */
  getPushInfo(token: string): Promise<PushInfo>;
  subscribePush(token: string, sub: PushSubscriptionInput): Promise<void>;
  unsubscribePush(token: string, endpoint: string): Promise<void>;
  testPush(token: string): Promise<{ sent: number; failed: number }>;

  getShipping(token: string): Promise<AdminShipping>;
  updateWilayas(token: string, updates: WilayaUpdate[]): Promise<number>;
  setFreeShipping(token: string, over: number | null): Promise<void>;
  getProfit(token: string, range: DateRange, locale: string): Promise<ProfitReport>;
  getAnalytics(token: string, range: DateRange, locale: string): Promise<AnalyticsReport>;
  getAds(token: string, range: DateRange): Promise<AdsReport>;
  listAdmins(token: string): Promise<TeamMember[]>;
  /** With a password: a new account is created with it (no email). Without: an invitation email (or promotion of an existing account). */
  inviteAdmin(token: string, email: string, role: AdminRole, permissions?: AdminPermission[], password?: string, ownProductsOnly?: boolean): Promise<TeamMember>;
  /** A new password for a member (not yourself; only an owner changes an owner's). */
  setAdminPassword(token: string, id: string, password: string): Promise<void>;
  /** Change what a member may open (not yourself). */
  setAdminAccess(token: string, id: string, role: AdminRole, permissions?: AdminPermission[], ownProductsOnly?: boolean): Promise<TeamMember>;
  /** Team members a product can be put in the charge of (members limited to their own products first). */
  listProductOwners(token: string): Promise<ProductOwner[]>;
  /** The signed-in member's role and permissions. */
  getMe(token: string): Promise<AdminMe>;
  removeAdmin(token: string, id: string): Promise<void>;
  listCustomers(token: string, f: CustomerFilters): Promise<AdminCustomerList>;
  listBuyers(token: string, kind: "repeat" | "returners", offset?: number): Promise<AdminBuyerList>;
  getCustomer(token: string, id: string): Promise<AdminCustomerDetail>;
  saveCustomerNote(token: string, id: string, note: string): Promise<void>;
  /** Deletes the customer's account, profile, favorites and note for good; their orders stay as guest orders. 409 `team_member`. */
  deleteCustomer(token: string, id: string): Promise<{ ok: true; ordersKept: number }>;
  listExpenses(token: string, range: DateRange): Promise<Expense[]>;
  saveExpense(token: string, id: string | null, input: ExpenseInput): Promise<Expense>;
  deleteExpense(token: string, id: string): Promise<void>;
  getProfitSettings(token: string): Promise<ProfitSettings>;
  saveProfitSettings(token: string, input: ProfitSettings): Promise<void>;
  getDelivery(token: string): Promise<AdminDelivery>;
  setDelivery(token: string, provider: string): Promise<AdminDelivery>;
  /** Copy the active delivery company's prices into the wilaya fees, delivery costs or both. */
  importRates(token: string, target: RatesTarget): Promise<ImportRatesResult>;
  setAutoRates(token: string, autoRates: "off" | RatesTarget): Promise<AdminDelivery>;
  setTrackingUrls(token: string, urls: Record<string, string>): Promise<AdminDelivery>;
  setCustomCompanies(token: string, names: string[]): Promise<AdminDelivery>;
  getStoreBrand(token: string): Promise<StoreBrandSettings>;
  saveStoreBrand(token: string, input: StoreBrandSettings): Promise<void>;
  refreshTracking(token: string, id: string): Promise<string>;
  listDiscountCodes(token: string): Promise<AdminDiscountCode[]>;
  saveDiscountCode(token: string, id: string | null, input: DiscountCodeInput): Promise<AdminDiscountCode>;
  deleteDiscountCode(token: string, id: string): Promise<void>;
  listSizeGuides(token: string): Promise<AdminSizeGuide[]>;
  saveSizeGuide(token: string, id: string | null, input: SizeGuideInput): Promise<AdminSizeGuide>;
  deleteSizeGuide(token: string, id: string): Promise<void>;
  moveSizeGuide(token: string, id: string, direction: -1 | 1): Promise<void>;
  getTracking(token: string): Promise<AdminTracking>;
  saveTracking(token: string, input: TrackingInput): Promise<AdminTracking>;
  testTracking(token: string, platform: "meta" | "tiktok"): Promise<TrackingTestResult>;
  listSlides(token: string): Promise<AdminSlide[]>;
  saveSlide(token: string, id: string | null, input: SlideInput): Promise<AdminSlide>;
  deleteSlide(token: string, id: string): Promise<void>;
  moveSlide(token: string, id: string, direction: -1 | 1): Promise<void>;

  listPages(token: string): Promise<AdminInfoPage[]>;
  savePage(token: string, slug: string, input: InfoPageInput): Promise<AdminInfoPage>;
  getWhatsappMessages(token: string): Promise<WhatsappMessages>;
  saveWhatsappMessages(token: string, input: WhatsappMessages): Promise<void>;
  getOrderSettings(token: string): Promise<OrderSettings>;
  saveOrderSettings(token: string, input: OrderSettings): Promise<OrderSettings>;
  getStoreInfo(token: string): Promise<AdminStoreInfo>;
  saveStoreInfo(token: string, input: AdminStoreInfo): Promise<void>;
  getWhyUs(token: string): Promise<AdminWhyUs>;
  saveWhyUs(token: string, input: AdminWhyUs): Promise<void>;
  listHomeCards(token: string): Promise<AdminHomeCard[]>;
  saveHomeCard(token: string, id: string | null, input: HomeCardInput): Promise<AdminHomeCard>;
  deleteHomeCard(token: string, id: string): Promise<void>;
  moveHomeCard(token: string, id: string, direction: -1 | 1): Promise<void>;
  listLooks(token: string): Promise<AdminLook[]>;
  saveLook(token: string, id: string | null, input: LookInput): Promise<AdminLook>;
  deleteLook(token: string, id: string): Promise<void>;
  moveLook(token: string, id: string, direction: -1 | 1): Promise<void>;
  getNewsletter(token: string): Promise<AdminNewsletter>;
  saveNewsletter(token: string, input: AdminNewsletter): Promise<void>;
  listSubscribers(token: string): Promise<NewsletterSubscribers>;
  deleteSubscriber(token: string, id: string): Promise<void>;

  getEvents(token: string): Promise<AdminEvents>;
  markEventsRead(token: string): Promise<void>;

  listBrands(token: string): Promise<AdminBrand[]>;
  saveBrand(token: string, input: BrandInput): Promise<AdminBrand>;
  deleteBrand(token: string, id: string): Promise<void>;
  /** Move a brand one step earlier (-1) or later (+1) in the strip. */
  moveBrand(token: string, id: string, direction: -1 | 1): Promise<void>;
  getBrandsStrip(token: string): Promise<BrandsStripSettings>;
  saveBrandsStrip(token: string, settings: BrandsStripSettings): Promise<void>;

  listOffers(token: string): Promise<AdminOffer[]>;
  saveOffer(token: string, input: OfferInput): Promise<AdminOffer>;
  deleteOffer(token: string, id: string): Promise<void>;

  getSalePage(token: string): Promise<SalePageSettings>;
  saveSalePage(token: string, settings: SalePageSettings): Promise<void>;

  getSiteContent(token: string): Promise<SiteContent>;
  saveSiteContent(token: string, content: SiteContent): Promise<void>;

  /** Uploads an image and returns its URL. */
  uploadImage(token: string, file: File): Promise<string>;
}
