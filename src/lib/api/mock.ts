import { PERMISSIONS, PRESETS, roleOf } from "@/lib/roles";
import type { AdminApi, AdminSizeGuide, AdminTracking, AdminBrand, AdminCategory, AdminCollection, AdminDiscountCode, AdminOffer, AdminSlide, AdminWhyUs, AdminWomenPage, AdminMenPage, AdminKidsPage, AdminInfoPage, AdminStoreInfo, AdminHomeCard, AdminLook, AdminNewsletter, AdminWilaya, AdminOrderDetail, TeamMember, AdminCustomerRow, Expense, ProfitSettings, ProfitReport, WhatsappMessages, AdminOrderRow, AdminProduct, BrandsStripSettings, OrderStatus, Overview, SalePageSettings, SiteContent, StoreSale, AdminReview, ReviewSettings, TranslationTerm } from "./types";
import { termKey } from "@/lib/clothing-terms";

/** Demo credentials for mock mode only (never valid against the real API). */
export const MOCK_CREDENTIALS = { email: "admin@store.test", password: "admin1234" } as const;

const overview: Overview = {
  newOrdersToday: 14,
  revenue: { today: 96_400, week: 612_300, month: 2_418_900 },
  revenueLast7Days: [71_200, 88_500, 64_900, 102_300, 95_100, 93_900, 96_400],
  ordersByStatus: { pending: 9, confirmed: 17, shipped: 23, delivered: 141, cancelled: 6, returned: 2 },
  topProducts: [
    { id: "p1", name: "Nylon Full Zip Hoodie", image: "/placeholders/hoodie-stone.svg", unitsSold: 48, revenue: 379_200 },
    { id: "p2", name: "Red Skate Mid Sneaker", image: "/placeholders/sneaker-red.svg", unitsSold: 31, revenue: 303_800 },
    { id: "p3", name: "Slim Denim Jean", image: "/placeholders/jeans-light.svg", unitsSold: 29, revenue: 156_600 },
    { id: "p4", name: "Hooded Deck Coat", image: "/placeholders/coat-sand.svg", unitsSold: 12, revenue: 154_800 },
  ],
  lowStock: [
    { variantId: "v1", productName: "Essential Hoodie Black", size: "XS", color: "black", stock: 0, image: "/placeholders/hoodie-black.svg" },
    { variantId: "v2", productName: "Chelsea Boot", size: "40", color: "brown", stock: 1, image: "/placeholders/boot-cream.svg" },
    { variantId: "v3", productName: "Red Skate Mid Sneaker", size: "42", color: "red", stock: 2, image: "/placeholders/sneaker-red.svg" },
  ],
};

// In-memory state so the dashboard is fully usable in mock mode (resets when the server restarts).
interface MockDb {
  brands: AdminBrand[];
  strip: BrandsStripSettings;
  offers: AdminOffer[];
  site: SiteContent;
  sale: SalePageSettings;
  orders: MockOrder[];
  readEventIds: Set<string>;
  products: AdminProduct[];
  categories: Omit<AdminCategory, "productCount" | "depth">[];
  collections: AdminCollection[];
  wilayas: AdminWilaya[];
  deliveryProvider: string;
  autoRates?: "off" | "fees" | "costs" | "both";
  customCompanies: string[];
  brand: { name: string; logoUrl: string | null; iconUrl: string | null };
  trackingUrls: Record<string, string>;
  freeShippingOver: number | null;
  codes: AdminDiscountCode[];
  sizeGuides: Omit<AdminSizeGuide, "usedBy">[];
  tracking: Omit<AdminTracking, "meta" | "tiktok"> & { meta: Omit<AdminTracking["meta"], "serverReady">; tiktok: Omit<AdminTracking["tiktok"], "serverReady"> };
  slides: AdminSlide[];
  whyUs: AdminWhyUs;
  womenPage: AdminWomenPage;
  menPage: AdminMenPage;
  kidsPage: AdminKidsPage;
  pages: AdminInfoPage[];
  storeInfo: AdminStoreInfo;
  homeCards: AdminHomeCard[];
  looks: AdminLook[];
  newsletter: AdminNewsletter;
  subscribers: { id: string; email: string; createdAt: string }[];
  expenses: Expense[];
  profitSettings: ProfitSettings;
  whatsapp: WhatsappMessages;
  team: TeamMember[];
  storeSales: (StoreSale & { variantId: string })[];
  reviews?: AdminReview[];
  reviewSettings?: ReviewSettings;
  stockAlerts?: { id: string; variantId: string; phone: string | null; locale: "ar" | "fr" | "en"; createdAt: string; notifiedAt: string | null }[];
  customers: (AdminCustomerRow & { note: string; favorites: number; phone: string | null })[];
}
/** An order as the dashboard shows it, with the customer's contact details kept only while it is pending (like the real API). */
type MockOrder = AdminOrderRow & {
  subtotal: number; shippingFee: number; discountTotal: number; discountCode: string | null; deliveryCompany: string | null; deliveryStatus: string | null; confirmedAt: string | null;
  items: AdminOrderDetail["items"]; contact: { name: string; phone: string; commune: string; daira: string | null; address: string } | null;
};

const g = globalThis as unknown as { __mockDb?: MockDb };
/** YYYY-MM-DD in Algeria (UTC+1, no daylight saving). */
const algeriaDay = (d: Date) => new Date(d.getTime() + 3600_000).toISOString().slice(0, 10);

const db = (): MockDb =>
  (g.__mockDb ??= {
    brands: [
      ["atlas", "ATLAS"], ["nordik", "NORDIK"], ["maison-alba", "Maison Alba"], ["kasbah", "KASBAH"],
      ["oasis", "OASIS"], ["tamda", "tamda"], ["riviera", "RIVIERA"], ["sahari", "SAHARI"],
    ].map(([slug, name]) => ({ id: `b_${slug}`, name: name!, logoUrl: `/placeholders/brands/${slug}.svg`, href: null, isActive: true })),
    strip: { enabled: true, animated: true, speed: 30, pauseOnHover: true, title: { ar: "علاماتنا التجارية", fr: "Nos marques", en: "Our brands" } },
    offers: [
      {
        id: "o_friday",
        label: { ar: "عرض محدود", fr: "Offre limitée", en: "Limited offer" },
        title: { ar: "خصم 35% يوم الجمعة فقط", fr: "-35% ce vendredi seulement", en: "35% off only this Friday" },
        subtitle: { ar: "واحصل على هدية مميزة", fr: "et recevez un cadeau", en: "and get a special gift" },
        ctaLabel: { ar: "اغتنم العرض", fr: "J'en profite", en: "Grab it now" },
        href: "/sale",
        imageUrl: "/placeholders/offer-1.svg",
        theme: "dark",
        showCountdown: true,
        startsAt: null,
        endsAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
        isActive: true,
      },
    ],
    orders: sampleOrders(),
    storeSales: [],
    ...sampleCatalog(),
    deliveryProvider: "manual",
    customCompanies: [],
    brand: { name: "Store", logoUrl: null, iconUrl: null },
    trackingUrls: {},
    wilayas: [
      [16, "الجزائر", "Alger", 500, 350], [31, "وهران", "Oran", 700, 450], [25, "قسنطينة", "Constantine", 700, 450], [9, "البليدة", "Blida", 500, 350], [19, "سطيف", "Sétif", 800, 550], [30, "ورقلة", "Ouargla", 1200, 800],
    ].map(([code, nameAr, nameFr, homeFee, deskFee]) => ({ code: code as number, nameAr: nameAr as string, nameFr: nameFr as string, homeFee: homeFee as number, deskFee: deskFee as number, homeCost: Math.round((homeFee as number) * 0.7), deskCost: Math.round((deskFee as number) * 0.7), active: true })),
    expenses: [
      { id: "ex_1", spentOn: new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), category: "ads" as const, platform: "facebook", campaign: "eid_sale", amount: 18_000, note: null },
      { id: "ex_2", spentOn: new Date(Date.now() - 864e5).toISOString().slice(0, 10), category: "ads" as const, platform: "tiktok", campaign: "new_hoodies", amount: 9_500, note: null },
      { id: "ex_3", spentOn: new Date().toISOString().slice(0, 10), category: "packaging" as const, platform: null, campaign: null, amount: 4_200, note: "Bags" },
    ],
    profitSettings: { returnFee: 200, returnedItemsLost: false, cardFeePercent: 0 },
    team: [
      { id: "t1", email: "admin@store.test", createdAt: null, lastSignInAt: new Date().toISOString(), isYou: true, role: "owner", permissions: [...PRESETS.owner], ownProductsOnly: false },
      { id: "t2", email: "staff@store.test", createdAt: null, lastSignInAt: null, isYou: false, role: "orders", permissions: [...PRESETS.orders], ownProductsOnly: false },
      { id: "t3", email: "vendor@store.test", createdAt: null, lastSignInAt: null, isYou: false, role: "custom", permissions: ["orders", "catalog"], ownProductsOnly: true },
    ],
    customers: [
      { id: "c1", name: "سارة مرابط", email: "sara@mail.test", phone: "0661987654", createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), orders: 5, delivered: 4, returned: 0, spent: 31_800, lastOrderAt: new Date(Date.now() - 2 * 864e5).toISOString(), hasNote: true, note: "تفضّل الاتصال بعد الخامسة مساءً", favorites: 6 },
      { id: "c2", name: "كريم بن علي", email: "karim@mail.test", phone: "0550123456", createdAt: new Date(Date.now() - 12 * 864e5).toISOString(), orders: 3, delivered: 1, returned: 2, spent: 7_900, lastOrderAt: new Date(Date.now() - 6 * 864e5).toISOString(), hasNote: false, note: "", favorites: 1 },
      { id: "c3", name: null, email: "new@mail.test", phone: null, createdAt: new Date(Date.now() - 864e5).toISOString(), orders: 0, delivered: 0, returned: 0, spent: 0, lastOrderAt: null, hasNote: false, note: "", favorites: 0 },
    ],
    whatsapp: {
      ask: { ar: "مرحباً {name} 👋\nاستلمنا طلبك رقم #{number} بقيمة {total}.\nهل تؤكد الطلب؟ أجبنا بـ «نعم» ليتم شحنه إليك.", fr: "Bonjour {name}, confirmez-vous la commande n°{number} ({total}) ?", en: "Hello {name}, do you confirm order #{number} ({total})?" },
      confirm: { ar: "مرحباً، أؤكد طلبي رقم #{number} ✅", fr: "Bonjour, je confirme ma commande n°{number} ✅", en: "Hello, I confirm my order #{number} ✅" },
      tracking: { ar: "تم تأكيد طلبك رقم #{number} ✅\nرقم التتبع: {tracking}\nتابع طلبك: {link}", fr: "Commande n°{number} confirmée ✅ Suivi : {tracking} {link}", en: "Order #{number} confirmed ✅ Tracking: {tracking} {link}" },
      backInStock: { ar: "مرحباً 👋\nالمقاس الذي طلبته عاد إلى المخزون: {product} — المقاس {size} {color}\nالكمية محدودة، اطلبه من هنا: {link}", fr: "Bonjour 👋\nLa taille demandée est de retour : {product} — taille {size} {color}\nStock limité, commandez ici : {link}", en: "Hello 👋\nThe size you asked for is back: {product} — size {size} {color}\nLimited stock, order here: {link}" },
    },
    freeShippingOver: 10000,
    sizeGuides: [
      {
        id: "sg_tops", name: "Hauts homme", unit: "cm" as const,
        title: { ar: "دليل مقاسات القمصان", fr: "Guide des tailles — hauts", en: "Tops size guide" },
        intro: { ar: "", fr: "", en: "" },
        columns: [{ key: "chest", label: { ar: "", fr: "", en: "" } }, { key: "length", label: { ar: "", fr: "", en: "" } }, { key: "shoulders", label: { ar: "", fr: "", en: "" } }],
        rows: [["S", "92-96", "70", "44", 160, 170, 55, 65], ["M", "96-100", "72", "46", 168, 178, 63, 74], ["L", "100-106", "74", "48", 175, 185, 72, 84], ["XL", "106-112", "76", "50", 180, 192, 82, 95]].map(([size, a, b, c, h1, h2, w1, w2]) => ({ size: size as string, values: [a as string, b as string, c as string], heightMin: h1 as number, heightMax: h2 as number, weightMin: w1 as number, weightMax: w2 as number })),
        howToMeasure: { ar: "- الصدر: قِس حول أعرض جزء من الصدر.\n- الطول: من أعلى الكتف إلى أسفل القطعة.", fr: "", en: "" },
        fitNote: { ar: "القصّة عادية. إن كنت بين مقاسين اختر الأكبر.", fr: "", en: "" },
        imageUrl: null,
      },
    ],
    tracking: { meta: { enabled: false, pixelId: "", testEventCode: "" }, tiktok: { enabled: false, pixelId: "", testEventCode: "" }, purchaseOn: "confirmed" as const, consent: { required: true, text: { ar: "", fr: "", en: "" } } },
    codes: [{ id: "dc_welcome", code: "WELCOME10", kind: "percent" as const, value: 10, minSubtotal: 3000, maxUses: null, usedCount: 4, startsAt: null, endsAt: null, isActive: true }],
    kidsPage: { enabled: true, title: { ar: "أطفال", fr: "Enfant", en: "Kids" }, subtitle: { ar: "ملابس الأولاد والبنات", fr: "Garçon et fille", en: "Boys and girls" }, heroUrl: null },
    menPage: { enabled: true, title: { ar: "رجال", fr: "Homme", en: "Men" }, subtitle: { ar: "أحدث ملابس الرجال", fr: "", en: "" }, heroUrl: null },
    womenPage: { enabled: true, title: { ar: "نساء", fr: "Femme", en: "Women" }, subtitle: { ar: "أحدث ملابس النساء", fr: "", en: "" }, heroUrl: null },
    pages: ["terms", "privacy", "returns", "shipping", "cod"].map((slug) => ({ slug, title: { ar: slug, fr: slug, en: slug }, body: { ar: "## مسودة\nنص تجريبي.", fr: "", en: "" }, isPublished: true, isDraft: true, updatedAt: new Date().toISOString() })),
    storeInfo: { phone: "", whatsapp: "", email: "", address: { ar: "", fr: "", en: "" }, hours: { ar: "", fr: "", en: "" }, siteTitle: { ar: "", fr: "", en: "" }, siteDescription: { ar: "", fr: "", en: "" } },
    whyUs: { enabled: true, title: { ar: "لماذا نحن", fr: "Pourquoi nous", en: "Why shop with us" }, items: [
      { icon: "truck", title: { ar: "توصيل إلى 58 ولاية", fr: "Livraison dans 58 wilayas", en: "Delivery to 58 wilayas" }, text: { ar: "نوصّل طلبك إلى باب بيتك.", fr: "", en: "" } },
      { icon: "card", title: { ar: "ادفع عند الاستلام", fr: "Paiement à la livraison", en: "Pay on delivery" }, text: { ar: "", fr: "", en: "" } },
    ] },
    looks: [
      { id: "lk_1", imageUrl: "/placeholders/hoodie-stone.svg", alt: { ar: "إطلالة شتوية", fr: "", en: "" }, name: { ar: "ستايل الشتاء", fr: "Style hiver", en: "" }, discountPercent: 10, collectionId: "col_winter", productIds: ["p_nylon-zip-hoodie", "p_slim-denim-jean"], productColors: [null, "blue"], piecesTotal: 13300, versions: [{ id: "lkv_1", imageUrl: "/placeholders/hoodie-black.svg", colors: ["black", null] }], isPublished: true },
      { id: "lk_2", imageUrl: "/placeholders/tee-cream-1.svg", alt: { ar: "", fr: "", en: "" }, name: { ar: "", fr: "", en: "" }, discountPercent: null, collectionId: null, productIds: [], productColors: [], piecesTotal: 0, versions: [], isPublished: false },
    ],
    homeCards: [
      { id: "hc_men", title: { ar: "رجال", fr: "Homme", en: "Men" }, subtitle: { ar: "أحدث الموديلات", fr: "", en: "" }, imageUrl: "/placeholders/hoodie-black-1.svg", href: "/search?category=outerwear", isActive: true },
      { id: "hc_casual", title: { ar: "كاجوال", fr: "Casual", en: "Casual" }, subtitle: { ar: "", fr: "", en: "" }, imageUrl: "/placeholders/tee-cream-1.svg", href: "/search?category=tops", isActive: true },
    ],
    newsletter: { enabled: true, title: { ar: "كن أول من يعلم", fr: "", en: "" }, subtitle: { ar: "اترك بريدك لتصلك العروض.", fr: "", en: "" }, button: { ar: "اشترك", fr: "", en: "" } },
    subscribers: [{ id: "ns_1", email: "sara@example.com", createdAt: new Date().toISOString() }],
    slides: [{ id: "sl_winter", title: { ar: "تشكيلة الشتاء", fr: "Collection hiver", en: "Winter Collection" }, subtitle: { ar: "قطع دافئة بخطوط بسيطة", fr: "", en: "" }, imageUrl: "/placeholders/hoodie-stone.svg", collectionId: "col_winter", linkUrl: null, isActive: true, startsAt: null, endsAt: null }],
    readEventIds: new Set<string>(),
    sale: {
      enabled: true,
      title: { ar: "التخفيضات", fr: "Promotions", en: "Sale" },
      subtitle: { ar: "أفضل العروض لفترة محدودة", fr: "Les meilleures offres, pour une durée limitée", en: "Our best deals, for a limited time" },
    },
    site: {
      announcement: {
        ar: "توصيل مجاني ابتداءً من 10,000 دج · الدفع عند الاستلام في 58 ولاية",
        fr: "Livraison gratuite dès 10 000 DA · Paiement à la livraison dans 58 wilayas",
        en: "Free delivery from 10,000 DA · Cash on delivery in 58 wilayas",
      },
      disclaimer: {
        ar: "نحن متجر مستقل وغير تابع لأي شركة. جميع العلامات التجارية والشعارات المذكورة ملك لأصحابها.",
        fr: "Nous sommes une boutique indépendante, non affiliée à aucune marque. Toutes les marques et logos cités appartiennent à leurs propriétaires respectifs.",
        en: "We are an independent store, not affiliated with any brand. All trademarks and logos mentioned belong to their respective owners.",
      },
    },
  });

function sampleOrders(): MockOrder[] {
  const item = (name: string, size: string, unitPrice: number, quantity = 1) => ({ id: `i_${Math.random().toString(36).slice(2, 8)}`, name, size, color: "", unitPrice, quantity, lineTotal: unitPrice * quantity });
  const mk = (n: number, status: OrderStatus, hoursAgo: number, wilayaCode: number, wilaya: string, fee: number, items: ReturnType<typeof item>[], who?: { name: string; phone: string; commune: string; address: string }): MockOrder => {
    const subtotal = items.reduce((t, i) => t + i.lineTotal, 0);
    const pending = status === "pending";
    return {
      id: `o_${n}`, orderNumber: n, status, paymentMethod: "cod", paymentStatus: status === "delivered" ? "paid" : "unpaid", deliveryType: "home", wilayaCode, wilaya,
      total: subtotal + fee, itemCount: items.reduce((t, i) => t + i.quantity, 0), trackingNumber: pending ? null : `YAL-${n * 7}`, createdAt: new Date(Date.now() - hoursAgo * 3600_000).toISOString(),
      customerName: pending && who ? who.name : null, customerPhone: pending && who ? who.phone : null,
      buyerRisk: n === 1007 ? ("watch" as const) : n === 1006 ? ("loyal" as const) : null,
      ad: n % 3 === 0 ? null : { source: n % 3 === 1 ? "facebook" : "tiktok", medium: "paid", campaign: n % 3 === 1 ? "eid_sale" : "new_hoodies", content: null },
      subtotal, shippingFee: fee, discountTotal: 0, discountCode: null, deliveryCompany: pending ? null : "yalidine", deliveryStatus: pending ? null : "created",
      confirmedAt: pending ? null : new Date(Date.now() - (hoursAgo - 1) * 3600_000).toISOString(), items,
      contact: pending && who ? { ...who, daira: null } : null,
    };
  };
  return [
    mk(1007, "pending", 0.5, 16, "الجزائر", 500, [item("Nylon Full Zip Hoodie", "M", 7900)], { name: "كريم بن علي", phone: "0550123456", commune: "عين بنيان", address: "12 شارع ديدوش مراد" }),
    mk(1006, "pending", 3, 31, "وهران", 700, [item("Red Skate Mid Sneaker", "42", 9800), item("Heavy Tee Black", "L", 2400, 2)], { name: "سارة مرابط", phone: "0661987654", commune: "بئر الجير", address: "حي النصر، عمارة 4" }),
    mk(1005, "confirmed", 20, 25, "قسنطينة", 700, [item("Slim Denim Jean", "S", 5400)]),
    mk(1004, "shipped", 30, 16, "الجزائر", 500, [item("Hooded Deck Coat", "L", 12900)]),
    mk(1003, "delivered", 50, 9, "البليدة", 500, [item("Henley Pullover", "M", 4200), item("Heavy Tee Cream", "M", 2400)]),
    mk(1002, "cancelled", 70, 19, "سطيف", 800, [item("Chelsea Boot", "41", 11500)]),
  ];
}

function ean13(first12: string) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (i % 2 ? 3 : 1);
  return first12 + ((10 - (sum % 10)) % 10);
}
/** A supplier-like EAN-13 for some sample variants (mock mode). */
const mockEan = (slug: string, i: number) => ean13(`613${String([...slug].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 1e8, 7)).padStart(8, "0")}${i}`);
function mockVariantRows(lang: "ar" | "fr") {
  return db().products.flatMap((p) => p.variants.map((v) => ({ variantId: v.id, productId: p.id, productName: p.name[lang] || p.name.ar, image: p.images[0]?.url ?? null, size: v.size, color: v.color, barcode: v.barcode, sku: v.sku, stock: v.stock, price: v.price, compareAtPrice: v.compareAtPrice, costPrice: v.costPrice })));
}

/** Six sample products with variants and local placeholder photos (mock mode only). */
function sampleCatalog() {
  const cat = (slug: string, ar: string, fr: string, en: string) => ({ id: `c_${slug}`, slug, name: { ar, fr, en }, imageUrl: null, isActive: true, parentId: null as string | null, sizeGuideId: null as string | null });
  const categories = [cat("outerwear", "ملابس خارجية", "Vestes & manteaux", "Outerwear"), { ...cat("tops", "قمصان وتيشرتات", "Hauts", "Tops"), sizeGuideId: "sg_tops" }, cat("footwear", "أحذية", "Chaussures", "Footwear"), cat("bottoms", "سراويل", "Bas", "Bottoms")];
  const p = (slug: string, ar: string, fr: string, en: string, categoryId: string, art: string, price: number, compare: number | null, sizes: string[], pub = true): AdminProduct => ({
    id: `p_${slug}`, slug, name: { ar, fr, en }, description: { ar: "", fr: "", en: "" }, categoryId, brandId: null, isPublished: pub, isNew: false, audience: "unisex", sizeGuideId: null, ownerId: null,
    images: [{ url: `/placeholders/${art}.svg`, color: null }],
    variants: sizes.map((size, i) => ({ id: `v_${slug}_${size}`, size, color: "", colorHex: null, sku: `${slug}-${size}`.toUpperCase(), barcode: i === 1 ? mockEan(slug, i) : null, stock: i === 0 ? 1 : 4 + i, price, compareAtPrice: compare, costPrice: Math.round(price * 0.55) })),
  });
  const products = [
    p("nylon-zip-hoodie", "هودي بسحاب نايلون", "Hoodie zippé en nylon", "Nylon Full Zip Hoodie", "c_outerwear", "hoodie-stone", 7900, null, ["XS", "S", "M", "L", "XL"]),
    p("hooded-deck-coat", "معطف طويل بقبعة", "Manteau long à capuche", "Hooded Deck Coat", "c_outerwear", "coat-sand", 12900, null, ["S", "M", "L"]),
    p("essential-hoodie-black", "هودي أسود أساسي", "Hoodie essentiel noir", "Essential Hoodie Black", "c_outerwear", "hoodie-black", 5900, 7200, ["S", "M", "L"], false),
    p("red-skate-mid", "حذاء رياضي أحمر", "Baskets rouges", "Red Skate Mid Sneaker", "c_footwear", "sneaker-red", 9800, null, ["41", "42", "43"]),
    p("chelsea-boot", "حذاء تشيلسي", "Bottines Chelsea", "Chelsea Boot", "c_footwear", "boot-cream", 11500, null, ["41", "42"]),
    p("slim-denim-jean", "جينز ضيّق فاتح", "Jean slim clair", "Slim Denim Jean", "c_bottoms", "jeans-light", 5400, 6500, ["S", "M", "L"]),
  ];
  const collections: AdminCollection[] = [{ id: "col_winter", slug: "winter", title: { ar: "تشكيلة الشتاء", fr: "Collection hiver", en: "Winter Collection" }, subtitle: { ar: "", fr: "", en: "" }, heroUrl: "/placeholders/hoodie-stone.svg", isPublished: true, productIds: ["p_nylon-zip-hoodie", "p_hooded-deck-coat"] }];
  return { products, categories, collections };
}

const mockTerms: TranslationTerm[] = [{ id: "term-1", ar: "سروال بالازو", fr: "Pantalons palazzo", en: "Palazzo trousers", updatedAt: "2026-12-17T10:00:00.000Z" }];
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const slugOf = (name: { fr: string; en: string }, fallback: string) =>
  (name.fr || name.en).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `${fallback}-${Math.random().toString(36).slice(2, 6)}`;
const move = <T extends { id: string }>(list: T[], id: string, direction: -1 | 1) => {
  const i = list.findIndex((x) => x.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j]!, list[i]!];
};

const newId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;

const orderById = (id: string) => {
  const o = db().orders.find((x) => x.id === id);
  if (!o) throw Object.assign(new Error("not found"), { status: 404 });
  return o;
};
const rowOf = (o: MockOrder): AdminOrderRow => ({
  id: o.id, orderNumber: o.orderNumber, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, deliveryType: o.deliveryType, wilayaCode: o.wilayaCode,
  wilaya: o.wilaya, total: o.total, itemCount: o.itemCount, trackingNumber: o.trackingNumber, createdAt: o.createdAt, customerName: o.customerName, customerPhone: o.customerPhone, ad: o.ad, buyerRisk: o.buyerRisk,
});
let mockPendingHours = 12;
const detailOf = (o: MockOrder): AdminOrderDetail => ({
  ...rowOf(o), subtotal: o.subtotal, shippingFee: o.shippingFee, discountTotal: o.discountTotal, lookDiscount: 0, looks: [], discountCode: o.discountCode, deliveryCompany: o.deliveryCompany,
  deliveryStatus: o.deliveryStatus, carrierTrackingUrl: null, confirmedAt: o.confirmedAt, items: o.items,
  customer: o.contact ? { ...o.contact, whatsappUrl: `https://wa.me/213${o.contact.phone.slice(1)}`, whatsappAskUrl: `https://wa.me/213${o.contact.phone.slice(1)}?text=${encodeURIComponent(`مرحباً ${o.contact.name}، هل تؤكد طلبك رقم #${o.orderNumber}؟`)}`, telUrl: `tel:${o.contact.phone}` } : null,
  buyer: o.buyerRisk ? { code: "7D20-9E41", previousOrders: o.buyerRisk === "high" ? 3 : o.buyerRisk === "watch" ? 2 : 5, delivered: o.buyerRisk === "loyal" ? 5 : 1, returned: o.buyerRisk === "high" ? 2 : o.buyerRisk === "watch" ? 1 : 0, cancelled: 0, risk: o.buyerRisk, sameConnectionOthers: o.buyerRisk === "high" ? 2 : 0 } : null,
  adEvents: o.status === "pending" ? null : { meta: { status: "sent", at: o.confirmedAt ?? o.createdAt, error: null }, tiktok: o.orderNumber % 2 ? { status: "failed", at: o.confirmedAt ?? o.createdAt, error: "Invalid access token" } : null },
  autoCancelAt: o.status === "pending" && o.paymentStatus !== "paid" ? new Date(new Date(o.createdAt).getTime() + mockPendingHours * 3_600_000).toISOString() : null,
  whatsappTrackingUrl: null,
});

export const mockApi: AdminApi = {
  async listOrders(_t, f) {
    let rows = db().orders.filter((o) => !f.status || o.status === f.status);
    if (f.q) rows = rows.filter((o) => String(o.orderNumber) === f.q!.replace(/^#/, "") || o.trackingNumber?.toLowerCase().includes(f.q!.toLowerCase()));
    const items = rows.slice(f.offset ?? 0, (f.offset ?? 0) + (f.limit ?? 30)).map(rowOf);
    return { items, total: rows.length };
  },
  async getOrder(_t, id) {
    return detailOf(orderById(id));
  },
  async confirmOrder(_t, id, input) {
    const o = orderById(id);
    if (o.status !== "pending") throw Object.assign(new Error("not pending"), { status: 409 });
    const auto = db().deliveryProvider !== "manual" && !input.trackingNumber;
    if (!auto && !input.trackingNumber) throw Object.assign(new Error("tracking required"), { status: 422 });
    const phone = o.contact?.phone;
    Object.assign(o, { status: "confirmed", deliveryCompany: auto ? db().deliveryProvider : input.company, trackingNumber: auto ? `YAL-MOCK-${o.orderNumber}` : input.trackingNumber, deliveryStatus: "created", confirmedAt: new Date().toISOString(), contact: null, customerName: null, customerPhone: null });
    return { ...detailOf(o), whatsappTrackingUrl: phone ? `https://wa.me/213${phone.slice(1)}?text=${encodeURIComponent(`تم تأكيد طلبك رقم #${o.orderNumber} ✅ رقم التتبع: ${o.trackingNumber}`)}` : null };
  },
  async listStoreSales(_t, date) {
    const day = date ?? algeriaDay(new Date());
    const items = db().storeSales.filter((x) => algeriaDay(new Date(x.soldAt)) === day).sort((a, b) => b.soldAt.localeCompare(a.soldAt));
    return { date: day, items, totals: { entries: items.length, units: items.reduce((n, x) => n + x.quantity, 0), amount: items.reduce((n, x) => n + x.total, 0) } };
  },
  async addStoreSale(_t, input, locale) {
    const lang = (locale === "fr" ? "fr" : "ar") as "ar" | "fr";
    const p = db().products.find((x) => x.variants.some((v) => v.id === input.variantId));
    const v = p?.variants.find((x) => x.id === input.variantId);
    if (!p || !v) throw fail(404, "Variant not found");
    const quantity = input.quantity ?? 1;
    if (v.stock < quantity) throw Object.assign(new Error("out_of_stock"), { status: 409 });
    v.stock -= quantity;
    const unitPrice = input.unitPrice ?? v.price;
    const sale = { id: newId("ss"), variantId: v.id, soldAt: input.soldAt ? new Date(input.soldAt).toISOString() : new Date().toISOString(), productId: p.id, productName: p.name[lang] || p.name.ar, image: p.images[0]?.url ?? null, color: v.color, size: v.size, quantity, unitPrice, total: unitPrice * quantity, note: input.note ?? null };
    db().storeSales.push(sale);
    return { id: sale.id, soldAt: sale.soldAt, productId: sale.productId, productName: sale.productName, image: sale.image, color: sale.color, size: sale.size, quantity, unitPrice, total: sale.total, note: sale.note };
  },
  async deleteStoreSale(_t, id) {
    const s = db().storeSales.find((x) => x.id === id);
    if (!s) throw fail(404, "Sale not found");
    db().storeSales = db().storeSales.filter((x) => x.id !== id);
    const v = db().products.flatMap((p) => p.variants).find((x) => x.id === s.variantId);
    if (v) v.stock += s.quantity;
    return { ok: true as const, stockRestored: Boolean(v) };
  },
  async listReviews(_t, query, locale) {
    const lang = (locale === "fr" ? "fr" : "ar") as "ar" | "fr";
    db().reviews ??= db().products.slice(0, 4).map((p, i) => ({
      id: newId("rv"), rating: [5, 4, 2, 5][i]!, body: ["قماش ممتاز والمقاس مضبوط، أنصح به.", "Très belle qualité, taille un peu grand.", "اللون مختلف قليلاً عن الصورة.", ""][i]!,
      name: ["أمينة ب.", "Karim", "سارة", "Yacine"][i]!, size: p.variants[0]?.size ?? "M", color: p.variants[0]?.color ?? "", photos: i === 0 ? [p.images[0]?.url ?? ""].filter(Boolean) : [],
      createdAt: new Date(Date.now() - (i + 1) * 2 * 864e5).toISOString(), reply: i === 1 ? { text: "Merci Karim !", at: new Date().toISOString() } : null,
      status: (["pending", "published", "pending", "hidden"] as const)[i]!, locale: (["ar", "fr", "ar", "fr"] as const)[i]!, productId: p.id, productName: p.name[lang] || p.name.ar, productSlug: p.slug, image: p.images[0]?.url ?? null, orderNumber: 1001 + i,
    }));
    const all = db().reviews!;
    const items = all.filter((r) => !query.status || r.status === query.status);
    const off = query.offset ?? 0;
    const n = (s: string) => all.filter((r) => r.status === s).length;
    return { items: items.slice(off, off + (query.limit ?? 30)), total: items.length, counts: { pending: n("pending"), published: n("published"), hidden: n("hidden") } };
  },
  async updateReview(_t, id, input) {
    const r = db().reviews?.find((x) => x.id === id);
    if (!r) throw fail(404, "Review not found");
    if (input.status) r.status = input.status;
    if (input.reply !== undefined) r.reply = input.reply ? { text: input.reply, at: new Date().toISOString() } : null;
    return r;
  },
  async deleteReview(_t, id) {
    db().reviews = (db().reviews ?? []).filter((x) => x.id !== id);
  },
  async getReviewSettings() {
    return (db().reviewSettings ??= { enabled: true, autoPublish: false });
  },
  async saveReviewSettings(_t, input) {
    db().reviewSettings = input;
  },
  async listStockAlerts(_t, locale) {
    const lang = (locale === "fr" ? "fr" : "ar") as "ar" | "fr";
    const all = db().products.flatMap((p) => p.variants.map((v) => ({ p, v })));
    // Sample requests the first time: one size back in stock, one still sold out.
    db().stockAlerts ??= all.slice(0, 2).flatMap(({ v }, i) => {
      if (i === 1) v.stock = 0;
      return ["0550123456", "0661987654", "0770112233"].slice(0, 3 - i).map((phone, j) => ({ id: newId("sa"), variantId: v.id, phone, locale: "ar" as const, createdAt: new Date(Date.now() - (j + 1) * 3 * 864e5).toISOString(), notifiedAt: null }));
    });
    const alerts = db().stockAlerts!;
    const groups = all
      .map(({ p, v }) => {
        const mine = alerts.filter((a) => a.variantId === v.id);
        const waiting = mine.filter((a) => !a.notifiedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const text = db().whatsapp.backInStock.ar.replace("{product}", p.name.ar).replace("{size}", v.size).replace("{color}", `(${v.color})`).replace("{link}", `https://shop.example/ar/products/${p.slug}`);
        return {
          variantId: v.id, productId: p.id, productName: p.name[lang] || p.name.ar, image: p.images[0]?.url ?? null, color: v.color, size: v.size, stock: v.stock,
          ready: v.stock > 0, waiting: waiting.length, notified: mine.length - waiting.length,
          requests: waiting.map((a) => ({ id: a.id, createdAt: a.createdAt, phone: `${a.phone!.slice(0, 4)} •• •• ${a.phone!.slice(-2)}`, whatsappUrl: `https://wa.me/213${a.phone!.slice(1)}?text=${encodeURIComponent(text)}` })),
        };
      })
      .filter((g) => g.waiting > 0)
      .sort((a, b) => Number(b.ready) - Number(a.ready) || b.waiting - a.waiting);
    const month = Date.now() - 30 * 864e5;
    return {
      groups,
      totals: { waiting: groups.reduce((n, g) => n + g.waiting, 0), ready: groups.filter((g) => g.ready).reduce((n, g) => n + g.waiting, 0), notified30d: alerts.filter((a) => a.notifiedAt && Date.parse(a.notifiedAt) > month).length },
    };
  },
  async markStockAlertsNotified(_t, ids) {
    let n = 0;
    for (const a of db().stockAlerts ?? []) {
      if (!ids.includes(a.id) || a.notifiedAt) continue;
      Object.assign(a, { notifiedAt: new Date().toISOString(), phone: null });
      n++;
    }
    return n;
  },
  async deleteStockAlerts(_t, ids) {
    const before = db().stockAlerts?.length ?? 0;
    db().stockAlerts = (db().stockAlerts ?? []).filter((a) => !ids.includes(a.id));
    return before - db().stockAlerts!.length;
  },
  async deleteOrder(_t, id) {
    const o = orderById(id);
    db().orders = db().orders.filter((x) => x.id !== id);
    return { ok: true as const, stockRestored: o.status === "pending" || o.status === "confirmed" };
  },
  async setOrderStatus(_t, id, status) {
    const o = orderById(id);
    const allowed: Record<string, OrderStatus[]> = { shipped: ["confirmed"], delivered: ["shipped"], returned: ["shipped", "delivered"], cancelled: ["pending", "confirmed"] };
    if (!allowed[status]!.includes(o.status)) throw Object.assign(new Error("invalid transition"), { status: 409 });
    o.status = status;
    if (status === "cancelled") Object.assign(o, { contact: null, customerName: null, customerPhone: null });
    if (status === "delivered") o.paymentStatus = "paid";
    if (status === "returned" && o.paymentStatus === "paid") o.paymentStatus = "refunded";
    return detailOf(o);
  },
  async getEvents() {
    const items = [...db().orders]
      .filter((o) => o.status === "pending" || o.status === "confirmed")
      .map((o, i) => ({ id: o.orderNumber, type: "order_created", orderId: o.id, orderNumber: o.orderNumber, total: o.total, createdAt: o.createdAt, read: db().readEventIds.has(o.id) || i > 1 }));
    return { unreadCount: items.filter((e) => !e.read).length, items };
  },
  async markEventsRead() {
    for (const o of db().orders) db().readEventIds.add(o.id);
  },

  async listProducts(_t, f, locale) {
    const d = db();
    const lang = (locale === "fr" ? "fr" : "ar") as "ar" | "fr";
    let rows = d.products.filter((p) => (!f.status || (f.status === "published") === p.isPublished) && (!f.categoryId || p.categoryId === f.categoryId) && (!f.ownerId || (f.ownerId === "none" ? !p.ownerId : p.ownerId === f.ownerId)));
    if (f.q) {
      const q = f.q.toLowerCase();
      rows = rows.filter((p) => [p.name.ar, p.name.fr, p.name.en, p.slug].some((x) => x.toLowerCase().includes(q)));
    }
    const items = rows.slice(f.offset ?? 0, (f.offset ?? 0) + (f.limit ?? 30)).map((p) => {
      const cheapest = [...p.variants].sort((a, b) => a.price - b.price)[0];
      const cat = d.categories.find((c) => c.id === p.categoryId);
      return {
        id: p.id, slug: p.slug, name: p.name[lang] || p.name.ar, categoryName: cat ? cat.name[lang] || cat.name.ar : "", isPublished: p.isPublished, isNew: p.isNew, audience: p.audience,
        price: cheapest?.price ?? null, compareAtPrice: cheapest?.compareAtPrice ?? null, totalStock: p.variants.reduce((n, v) => n + v.stock, 0), variantCount: p.variants.length, soldOut: p.variants.filter((v) => v.stock <= 0).map((v) => ({ color: v.color, size: v.size })), image: p.images[0]?.url ?? null, ownerId: p.ownerId,
      };
    });
    return { items, total: rows.length };
  },
  async getProduct(_t, id) {
    const p = db().products.find((x) => x.id === id);
    if (!p) throw fail(404, "Product not found");
    return p;
  },
  async saveProduct(_t, id, input) {
    const d = db();
    if (input.isPublished && (!input.variants?.length || !input.images?.length)) throw fail(422, "A published product needs at least one variant and one image");
    const old = id ? d.products.find((x) => x.id === id) : undefined;
    if (id && !old) throw fail(404, "Product not found");
    const product: AdminProduct = {
      id: old?.id ?? newId("p"), slug: old?.slug ?? slugOf(input.name, "product"), name: { ...input.name }, description: { ar: input.description?.ar ?? "", fr: input.description?.fr ?? "", en: input.description?.en ?? "" },
      categoryId: input.categoryId, brandId: input.brandId ?? null, isPublished: input.isPublished ?? false, isNew: input.isNew ?? false, audience: input.audience ?? "unisex",
      sizeGuideId: input.sizeGuideId === undefined ? (old?.sizeGuideId ?? null) : input.sizeGuideId,
      ownerId: input.ownerId === undefined ? (old?.ownerId ?? null) : input.ownerId,
      images: (input.images ?? []).map((url, i) => ({ url, color: input.imageColors?.[i] ?? null })),
      variants: (input.variants ?? []).map((v) => ({ id: v.id ?? newId("v"), size: v.size, color: v.color ?? "", colorHex: v.colorHex ?? null, sku: v.sku?.trim() ? v.sku.trim().toUpperCase() : null, barcode: v.barcode === undefined ? (old?.variants.find((o) => o.id === v.id)?.barcode ?? null) : v.barcode?.replace(/\s+/g, "").toUpperCase() || null, stock: v.stock, price: v.price, compareAtPrice: v.compareAtPrice ?? null, costPrice: v.costPrice ?? null })),
    };
    const codes = product.variants.map((v) => v.barcode).filter(Boolean);
    if (new Set(codes).size !== codes.length || d.products.some((o) => o.id !== product.id && o.variants.some((v) => v.barcode && codes.includes(v.barcode)))) throw Object.assign(fail(409, "This barcode already belongs to another product"), { code: "barcode_taken" });
    if (old) d.products[d.products.indexOf(old)] = product;
    else d.products.unshift(product);
    return product;
  },
  async deleteProduct(_t, id) {
    const d = db();
    d.products = d.products.filter((p) => p.id !== id);
    for (const c of d.collections) c.productIds = c.productIds.filter((x) => x !== id);
  },
  async publishProducts(_t, ids, isPublished) {
    let n = 0;
    for (const p of db().products) if (ids.includes(p.id) && (!isPublished || (p.variants.length && p.images.length))) { p.isPublished = isPublished; n++; }
    return n;
  },
  async setAudience(_t, ids, audience) {
    let n = 0;
    for (const p of db().products) if (ids.includes(p.id)) { p.audience = audience; n++; }
    return n;
  },
  async getKidsPage() {
    return db().kidsPage;
  },
  async saveKidsPage(_t, input) {
    db().kidsPage = input;
  },
  async getMenPage() {
    return db().menPage;
  },
  async saveMenPage(_t, input) {
    db().menPage = input;
  },
  async getWomenPage() {
    return db().womenPage;
  },
  async saveWomenPage(_t, input) {
    db().womenPage = input;
  },
  async listCategories() {
    const d = db();
    const out: AdminCategory[] = [];
    const walk = (parent: string | null, depth: number) => {
      for (const c of d.categories.filter((x) => x.parentId === parent)) {
        out.push({ ...c, depth, productCount: d.products.filter((p) => p.categoryId === c.id).length });
        walk(c.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  },
  async saveCategory(_t, id, input) {
    const d = db();
    const existing = id ? d.categories.find((c) => c.id === id) : undefined;
    if (id && !existing) throw fail(404, "Category not found");
    const parentId = input.parentId === undefined ? (existing?.parentId ?? null) : input.parentId;
    for (let cur = parentId; cur; cur = d.categories.find((c) => c.id === cur)?.parentId ?? null) if (cur === id) throw Object.assign(fail(422, "A category cannot be placed under itself"), { code: "category_cycle" });
    const sizeGuideId = input.sizeGuideId === undefined ? (existing?.sizeGuideId ?? null) : input.sizeGuideId;
    const base = { name: { ...input.name }, imageUrl: input.imageUrl ?? null, isActive: input.isActive ?? true, parentId, sizeGuideId };
    const cat = existing ? Object.assign(existing, base) : { id: newId("c"), slug: slugOf(input.name, "category"), ...base };
    if (!existing) d.categories.push(cat);
    return (await mockApi.listCategories("")).find((c) => c.id === cat.id)!;
  },
  async deleteCategory(_t, id) {
    const d = db();
    if (d.products.some((p) => p.categoryId === id)) throw fail(409, "Move or delete the category's products first");
    if (d.categories.some((c) => c.parentId === id)) throw Object.assign(fail(409, "Move or delete its sub-categories first"), { code: "category_has_children" });
    d.categories = d.categories.filter((c) => c.id !== id);
  },
  async moveCategory(_t, id, direction) {
    const d = db();
    const me = d.categories.find((c) => c.id === id);
    if (!me) return;
    const sisters = d.categories.filter((c) => c.parentId === me.parentId);
    const j = sisters.indexOf(me) + direction;
    if (j < 0 || j >= sisters.length) return;
    const a = d.categories.indexOf(me), b = d.categories.indexOf(sisters[j]!);
    [d.categories[a], d.categories[b]] = [d.categories[b]!, d.categories[a]!];
  },
  async listCollections() {
    return db().collections;
  },
  async saveCollection(_t, id, input) {
    const d = db();
    const existing = id ? d.collections.find((c) => c.id === id) : undefined;
    if (id && !existing) throw fail(404, "Collection not found");
    const base = { title: { ...input.title }, subtitle: { ar: input.subtitle?.ar ?? "", fr: input.subtitle?.fr ?? "", en: input.subtitle?.en ?? "" }, heroUrl: input.heroUrl ?? null, isPublished: input.isPublished ?? false, productIds: [...new Set(input.productIds ?? [])] };
    const col = existing ? Object.assign(existing, base) : { id: newId("col"), slug: slugOf(input.title, "collection"), ...base };
    if (!existing) d.collections.push(col);
    return col;
  },
  async deleteCollection(_t, id) {
    db().collections = db().collections.filter((c) => c.id !== id);
  },
  async moveCollection(_t, id, direction) {
    move(db().collections, id, direction);
  },
  async listVariants(_t, f, locale) {
    const lang = (locale === "fr" ? "fr" : "ar") as "ar" | "fr";
    let rows = mockVariantRows(lang);
    if (f.lowStock) rows = rows.filter((r) => r.stock <= 3);
    if (f.productId) rows = rows.filter((r) => r.productId === f.productId);
    if (f.categoryId) {
      // The category and its sub-categories.
      const cats = db().categories;
      const ids = new Set([f.categoryId]);
      for (let grew = true; grew; ) {
        grew = false;
        for (const c of cats) if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) { ids.add(c.id); grew = true; }
      }
      const inCat = new Set(db().products.filter((p) => ids.has(p.categoryId)).map((p) => p.id));
      rows = rows.filter((r) => inCat.has(r.productId));
    }
    if (f.withoutBarcode) rows = rows.filter((r) => !r.barcode);
    if (f.q) rows = rows.filter((r) => `${r.productName} ${r.size} ${r.barcode ?? ""} ${r.sku ?? ""}`.toLowerCase().includes(f.q!.toLowerCase()));
    return { items: rows.slice(f.offset ?? 0, (f.offset ?? 0) + (f.limit ?? 100)), total: rows.length };
  },
  async bulkUpdateVariants(_t, updates) {
    const all = db().products.flatMap((p) => p.variants);
    // all or nothing: validate first
    for (const u of updates) {
      const v = all.find((x) => x.id === u.variantId);
      if (!v) throw fail(404, "A variant does not exist");
      const price = u.price ?? v.price;
      const compare = u.compareAtPrice === undefined ? v.compareAtPrice : u.compareAtPrice;
      if (compare !== null && compare <= price) throw fail(422, "The compare-at price must be higher than the price");
    }
    for (const u of updates) {
      const v = all.find((x) => x.id === u.variantId)!;
      if (u.price !== undefined) v.price = u.price;
      if (u.compareAtPrice !== undefined) v.compareAtPrice = u.compareAtPrice;
      if (u.stock !== undefined) v.stock = u.stock;
      if (u.costPrice !== undefined) v.costPrice = u.costPrice;
    }
    return updates.length;
  },
  async lookupCode(_t, code, locale) {
    const c = code.replace(/\s+/g, "").toUpperCase();
    const rows = mockVariantRows(locale === "fr" ? "fr" : "ar");
    return rows.find((r) => r.barcode === c) ?? rows.find((r) => r.sku === c) ?? null;
  },
  async receiveStock(_t, items) {
    const all = db().products.flatMap((p) => p.variants);
    if (items.some((i) => !all.some((v) => v.id === i.variantId))) throw fail(404, "A variant does not exist");
    const sum = new Map<string, number>();
    for (const i of items) sum.set(i.variantId, (sum.get(i.variantId) ?? 0) + i.quantity);
    const out = [...sum].map(([id, n]) => { const v = all.find((x) => x.id === id)!; v.stock += n; return { variantId: id, stock: v.stock }; });
    return { updated: out.length, units: [...sum.values()].reduce((a, b) => a + b, 0), items: out };
  },
  async setBarcode(_t, id, barcode, locale) {
    const all = db().products.flatMap((p) => p.variants);
    const v = all.find((x) => x.id === id);
    if (!v) throw fail(404, "Variant not found");
    const c = barcode?.replace(/\s+/g, "").toUpperCase() || null;
    if (c && all.some((x) => x.id !== id && x.barcode === c)) throw Object.assign(fail(409, "This barcode already belongs to another product"), { code: "barcode_taken" });
    v.barcode = c;
    return mockVariantRows(locale === "fr" ? "fr" : "ar").find((r) => r.variantId === id)!;
  },
  async assignBarcodes(_t, ids) {
    const all = db().products.flatMap((p) => p.variants);
    let n = all.filter((v) => v.barcode?.startsWith("200")).length;
    return {
      items: [...new Set(ids)].map((id) => {
        const v = all.find((x) => x.id === id);
        if (!v) throw fail(404, "A variant does not exist");
        if (v.barcode) return { variantId: id, barcode: v.barcode, created: false };
        v.barcode = ean13(`200${String(++n).padStart(9, "0")}`);
        return { variantId: id, barcode: v.barcode, created: true };
      }),
    };
  },

  async countStock(_t, items) {
    const all = db().products.flatMap((p) => p.variants);
    if (items.some((i) => !all.some((v) => v.id === i.variantId))) throw fail(404, "A variant does not exist");
    const out = items.map((i) => {
      const v = all.find((x) => x.id === i.variantId)!;
      const difference = i.counted - i.expected;
      v.stock = Math.max(0, v.stock + difference);
      return { variantId: i.variantId, stock: v.stock, difference };
    });
    const sum = (f: (i: (typeof items)[number]) => number) => items.reduce((a, i) => a + f(i), 0);
    return { updated: out.filter((o) => o.difference).length, expected: sum((i) => i.expected), counted: sum((i) => i.counted), missing: sum((i) => Math.max(0, i.expected - i.counted)), extra: sum((i) => Math.max(0, i.counted - i.expected)), items: out };
  },

  // Learned translations (in memory; keyed by the folded Arabic like the API).
  async listTerms() {
    return [...mockTerms].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async learnTerm(_t, term) {
    const key = termKey(term.ar);
    let row = mockTerms.find((x) => termKey(x.ar) === key);
    if (!row) {
      row = { id: crypto.randomUUID(), ar: term.ar, fr: "", en: "", updatedAt: "" };
      mockTerms.push(row);
    }
    Object.assign(row, { ar: term.ar, fr: term.fr || row.fr, en: term.en || row.en, updatedAt: new Date().toISOString() });
    return row;
  },
  async updateTerm(_t, id, term) {
    const row = mockTerms.find((x) => x.id === id);
    if (!row) throw fail(404, "Unknown term");
    if (mockTerms.some((x) => x.id !== id && termKey(x.ar) === termKey(term.ar))) throw Object.assign(fail(409, "This Arabic name is already saved"), { code: "term_exists" });
    Object.assign(row, term, { updatedAt: new Date().toISOString() });
    return row;
  },
  async deleteTerm(_t, id) {
    const i = mockTerms.findIndex((x) => x.id === id);
    if (i < 0) throw fail(404, "Unknown term");
    mockTerms.splice(i, 1);
  },

  // Mock mode cannot send real notifications (no server keys).
  async getPushInfo() {
    return { publicKey: null, devices: 0 };
  },
  async subscribePush() {
    throw Object.assign(fail(409, "Notifications are not set up on the server"), { code: "push_not_configured" });
  },
  async unsubscribePush() {},
  async testPush() {
    return { sent: 0, failed: 0 };
  },

  async getShipping() {
    return { freeShippingOver: db().freeShippingOver, wilayas: db().wilayas };
  },
  async updateWilayas(_t, updates) {
    for (const u of updates) {
      const w = db().wilayas.find((x) => x.code === u.code);
      if (!w) throw fail(404, "Wilaya does not exist");
      Object.assign(w, { ...(u.homeFee !== undefined && { homeFee: u.homeFee }), ...(u.deskFee !== undefined && { deskFee: u.deskFee }), ...(u.homeCost !== undefined && { homeCost: u.homeCost }), ...(u.deskCost !== undefined && { deskCost: u.deskCost }), ...(u.active !== undefined && { active: u.active }) });
    }
    return updates.length;
  },
  async listAdmins() {
    return db().team;
  },
  async getMe() {
    const me = db().team.find((m) => m.isYou)!;
    return { id: me.id, role: me.role, permissions: me.permissions, ownProductsOnly: me.ownProductsOnly };
  },
  async listProductOwners() {
    return db().team.filter((m) => m.permissions.length > 0).map((m) => ({ id: m.id, email: m.email, ownProductsOnly: m.ownProductsOnly })).sort((a, b) => Number(b.ownProductsOnly) - Number(a.ownProductsOnly) || a.email.localeCompare(b.email));
  },
  async setAdminAccess(_t, id, role, permissions, ownProductsOnly) {
    const m = db().team.find((x) => x.id === id);
    if (!m) throw fail(404, "Not an admin");
    if (m.isYou) throw fail(409, "Not yourself");
    const list = role === "custom" ? PERMISSIONS.filter((p) => permissions?.includes(p)) : [...PRESETS[role]];
    const r = role === "custom" ? roleOf(list) : role;
    Object.assign(m, { role: r, permissions: list, ownProductsOnly: r === "owner" ? false : (ownProductsOnly ?? m.ownProductsOnly) });
    return m;
  },
  async setAdminPassword(_t, id) {
    const m = db().team.find((x) => x.id === id);
    if (!m) throw fail(404, "Not an admin");
    if (m.isYou) throw fail(409, "Not yourself");
  },
  async inviteAdmin(_t, email, role, permissions, _password, ownProductsOnly) {
    if (db().team.some((x) => x.email === email.toLowerCase())) throw fail(409, "Already in the team");
    const list = role === "custom" ? PERMISSIONS.filter((p) => permissions?.includes(p)) : [...PRESETS[role]];
    const m: TeamMember = { id: newId("t"), email: email.toLowerCase(), createdAt: null, lastSignInAt: null, isYou: false, role: role === "custom" ? roleOf(list) : role, permissions: list, ownProductsOnly: false };
    m.ownProductsOnly = m.role !== "owner" && !!ownProductsOnly;
    db().team.push(m);
    return m;
  },
  async removeAdmin(_t, id) {
    const m = db().team.find((x) => x.id === id);
    if (!m) throw fail(404, "Not an admin");
    if (m.isYou || db().team.length <= 1) throw fail(409, "Cannot remove");
    db().team = db().team.filter((x) => x.id !== id);
    for (const p of db().products) if (p.ownerId === id) p.ownerId = null;
  },
  async listCustomers(_t, f) {
    const q = (f.q ?? "").toLowerCase();
    const rows = db().customers.filter((c) => !q || [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q)));
    const order = { spent: (a: AdminCustomerRow, b: AdminCustomerRow) => b.spent - a.spent, orders: (a: AdminCustomerRow, b: AdminCustomerRow) => b.orders - a.orders, recent: (a: AdminCustomerRow, b: AdminCustomerRow) => (b.lastOrderAt ?? "").localeCompare(a.lastOrderAt ?? ""), new: (a: AdminCustomerRow, b: AdminCustomerRow) => b.createdAt.localeCompare(a.createdAt) }[f.sort ?? "spent"];
    return { items: [...rows].sort(order).map((c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, createdAt: c.createdAt, orders: c.orders, delivered: c.delivered, returned: c.returned, spent: c.spent, lastOrderAt: c.lastOrderAt, hasNote: c.hasNote })), total: rows.length, guests: { orders: 118, delivered: 96, sales: 702_000 } };
  },
  async listBuyers(_t, kind) {
    const mk = (code: string, orders: number, delivered: number, returned: number, cancelled: number, spent: number, risk: "loyal" | "watch" | "high" | null) => ({
      code, orders, delivered, returned, cancelled, spent, risk, lastOrderAt: new Date(Date.now() - orders * 864e5).toISOString(),
      recentOrders: db().orders.slice(0, Math.min(orders, 3)).map((o) => ({ id: o.id, orderNumber: o.orderNumber, status: o.status, total: o.total, createdAt: o.createdAt })),
    });
    const repeat = [mk("A3F9-12BC", 6, 6, 0, 0, 41_200, "loyal"), mk("7D20-9E41", 3, 1, 2, 0, 5_400, "high"), mk("0B6C-55AA", 2, 1, 1, 1, 6_900, "watch")];
    const items = kind === "repeat" ? repeat : repeat.filter((b) => b.returned >= 1).sort((a, b) => b.returned - a.returned);
    return { items, total: items.length, counts: { repeat: repeat.length, returners: repeat.filter((b) => b.returned >= 1).length } };
  },
  async getCustomer(_t, id) {
    const c = db().customers.find((x) => x.id === id);
    if (!c) throw fail(404, "Customer not found");
    const digits = (c.phone ?? "").replace(/\D/g, "");
    const orderList = db().orders.slice(0, Math.min(c.orders, 4)).map((o) => ({ id: o.id, orderNumber: o.orderNumber, status: o.status, total: o.total, itemCount: o.itemCount, createdAt: o.createdAt }));
    return { ...c, whatsappUrl: digits ? `https://wa.me/213${digits.slice(1)}` : null, orderList };
  },
  async deleteCustomer(_t, id) {
    const list = db().customers;
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) throw fail(404, "Customer not found");
    const [c] = list.splice(i, 1);
    return { ok: true as const, ordersKept: c!.orders };
  },
  async saveCustomerNote(_t, id, note) {
    const c = db().customers.find((x) => x.id === id);
    if (!c) throw fail(404, "Customer not found");
    c.note = note;
    c.hasNote = note.length > 0;
  },
  async getAds(_t, range) {
    const today = new Date().toISOString().slice(0, 10);
    const from = range.from ?? today.slice(0, 8) + "01";
    const to = range.to ?? today;
    const spend = (s: string, c: string) => db().expenses.filter((e) => e.category === "ads" && e.platform === s && (e.campaign ?? "") === c && e.spentOn >= from && e.spentOn <= to).reduce((n, e) => n + e.amount, 0);
    const mk = (source: string, campaign: string, orders: number, delivered: number, returned: number, sales: number, profit: number) => {
      const sp = spend(source, campaign);
      return { source, campaign, orders, delivered, returned, inProgress: orders - delivered - returned, sales, profit, spend: sp, netProfit: profit - sp, roas: sp > 0 ? Math.round((sales / sp) * 100) / 100 : null, costPerOrder: sp > 0 && orders > 0 ? Math.round(sp / orders) : null };
    };
    const campaigns = [mk("facebook", "eid_sale", 62, 48, 5, 372_000, 131_000), mk("tiktok", "new_hoodies", 31, 22, 4, 168_500, 52_000), mk("", "", 40, 35, 2, 255_000, 98_000)].sort((a, b) => b.netProfit - a.netProfit);
    const sum = (f: (r: (typeof campaigns)[number]) => number) => campaigns.reduce((n, r) => n + f(r), 0);
    return { from, to, campaigns, totals: { orders: sum((r) => r.orders), sales: sum((r) => r.sales), profit: sum((r) => r.profit), spend: sum((r) => r.spend), netProfit: sum((r) => r.netProfit) } };
  },
  async getAnalytics(_t, range) {
    const days: string[] = [];
    for (let d = new Date(`${range.from ?? "2026-12-01"}T12:00:00Z`), end = new Date(`${range.to ?? "2026-12-13"}T12:00:00Z`); d <= end && days.length < 366; d = new Date(d.getTime() + 864e5)) days.push(d.toISOString().slice(0, 10));
    const daily = days.map((day, i) => ({ day, visitors: 60 + ((i * 37) % 55), views: 190 + ((i * 53) % 120), orders: 1 + ((i * 7) % 5) }));
    const sum = (k: "visitors" | "views" | "orders") => daily.reduce((n, d) => n + d[k], 0);
    const visitors = sum("visitors");
    const orders = sum("orders");
    return {
      from: days[0]!, to: days.at(-1)!,
      totals: { visitors, views: sum("views"), orders, conversionPercent: Math.round((orders / visitors) * 1000) / 10 },
      previous: { from: days[0]!, to: days[0]!, visitors: Math.round(visitors * 0.8), views: Math.round(sum("views") * 0.85), orders: Math.round(orders * 0.9) },
      daily,
      funnel: { visitors, productViewers: Math.round(visitors * 0.62), cartAdders: Math.round(visitors * 0.14), checkoutStarters: Math.round(visitors * 0.07), orders },
      pages: [{ path: "/", count: 1840 }, { path: "/products/nylon-zip-hoodie", count: 410 }, { path: "/sale", count: 360 }, { path: "/men", count: 290 }, { path: "/search", count: 150 }],
      products: [
        { productId: "p1", name: "Nylon Full Zip Hoodie", slug: "nylon-zip-hoodie", image: null, views: 410, unitsOrdered: 22 },
        { productId: "p2", name: "Red Skate Mid Sneaker", slug: "red-skate-mid", image: null, views: 330, unitsOrdered: 4 },
      ],
      sources: [{ source: "facebook", count: Math.round(visitors * 0.45) }, { source: "direct", count: Math.round(visitors * 0.25) }, { source: "tiktok", count: Math.round(visitors * 0.18) }, { source: "google", count: Math.round(visitors * 0.1) }],
      devices: [{ device: "mobile", count: Math.round(visitors * 0.86) }, { device: "desktop", count: Math.round(visitors * 0.12) }, { device: "tablet", count: Math.round(visitors * 0.02) }],
      locales: [{ locale: "ar", count: Math.round(visitors * 0.6) }, { locale: "fr", count: Math.round(visitors * 0.37) }, { locale: "en", count: Math.round(visitors * 0.03) }],
      searches: [{ query: "veste", count: 48 }, { query: "jordan", count: 31 }, { query: "survêtement", count: 19 }],
    };
  },
  async getProfit(_t, range) {
    const demo = [
      { key: "p1", name: "Nylon Full Zip Hoodie", unitsSold: 48, unitsReturned: 2, sales: 379_200, productCost: 211_000, deliveryCost: 21_000, returnLoss: 1_200 },
      { key: "p2", name: "Red Skate Mid Sneaker", unitsSold: 31, unitsReturned: 3, sales: 303_800, productCost: 170_000, deliveryCost: 14_000, returnLoss: 1_800 },
      { key: "p3", name: "Slim Denim Jean", unitsSold: 29, unitsReturned: 1, sales: 156_600, productCost: 98_000, deliveryCost: 12_000, returnLoss: 600 },
    ].map((x) => ({ ...x, profit: x.sales - x.productCost - x.deliveryCost - x.returnLoss }));
    const today = new Date().toISOString().slice(0, 10);
    const from = range.from ?? today.slice(0, 8) + "01";
    const to = range.to ?? today;
    const exp = db().expenses.filter((e) => e.spentOn >= from && e.spentOn <= to);
    const byCat = new Map<Expense["category"], number>();
    for (const e of exp) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount);
    const total = exp.reduce((n, e) => n + e.amount, 0);
    // Demo numbers: a month of sales with returns.
    const s = db().profitSettings;
    const sales = 1_240_000, shipping = 96_000, productCost = 682_000, deliveryCost = 71_000, returnedOrders = 6, deliveredOrders = 141;
    const deliveryLoss = returnedOrders * 400, returnFees = returnedOrders * s.returnFee;
    const report: ProfitReport = {
      from, to,
      delivered: { orders: deliveredOrders, sales, shippingCollected: shipping, productCost, deliveryCost, cardFees: 0 },
      returned: { orders: returnedOrders, deliveryLoss, returnFees, lostGoods: 0 },
      inStore: { entries: 0, units: 0, sales: 0, productCost: 0, itemsWithoutCost: 0 },
      expenses: { total, byCategory: [...byCat].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount) },
      netProfit: sales + shipping - productCost - deliveryCost - deliveryLoss - returnFees - total,
      returnRatePercent: Math.round((returnedOrders / (deliveredOrders + returnedOrders)) * 100),
      warnings: { itemsWithoutCost: 0, activeWilayasWithoutDeliveryCost: 0 },
      byProduct: demo,
    };
    return report;
  },
  async listExpenses(_t, range) {
    const today = new Date().toISOString().slice(0, 10);
    const from = range.from ?? today.slice(0, 8) + "01";
    const to = range.to ?? today;
    return db().expenses.filter((e) => e.spentOn >= from && e.spentOn <= to).sort((a, b) => b.spentOn.localeCompare(a.spentOn));
  },
  async saveExpense(_t, id, input) {
    const row: Expense = { id: id ?? newId("ex"), spentOn: input.spentOn, category: input.category, platform: input.platform ?? null, campaign: input.campaign ?? null, amount: input.amount, note: input.note ?? null };
    const i = db().expenses.findIndex((e) => e.id === id);
    if (id && i < 0) throw fail(404, "Expense not found");
    if (i >= 0) db().expenses[i] = row;
    else db().expenses.push(row);
    return row;
  },
  async deleteExpense(_t, id) {
    db().expenses = db().expenses.filter((e) => e.id !== id);
  },
  async getProfitSettings() {
    return db().profitSettings;
  },
  async saveProfitSettings(_t, input) {
    db().profitSettings = input;
  },
  async getDelivery() {
    return {
      provider: db().deliveryProvider,
      trackingUrls: db().trackingUrls,
      providers: [{ id: "manual", name: "Manual", configured: true }, { id: "yalidine", name: "Yalidine", configured: true }],
      customCompanies: db().customCompanies.map((name) => ({ id: name.trim().toLowerCase(), name })),
      ratesFrom: ["yalidine"],
      autoRates: db().autoRates ?? "off",
    };
  },
  async importRates(_t, target) {
    if (db().deliveryProvider !== "yalidine") throw Object.assign(new Error("no price list"), { status: 409 });
    for (const w of db().wilayas.slice(0, 48)) {
      if (target !== "costs") { w.homeFee = 600; w.deskFee = 400; }
      if (target !== "fees") { w.homeCost = 600; w.deskCost = 400; }
    }
    return { provider: "yalidine", updated: 48, missing: db().wilayas.slice(48).map((w) => w.code) };
  },
  async setAutoRates(_t, autoRates) {
    db().autoRates = autoRates;
    return this.getDelivery("");
  },
  async setCustomCompanies(_t, names) {
    const ids = names.map((n) => n.trim().toLowerCase());
    if (new Set(ids).size !== ids.length || ids.some((i) => i === "manual" || i === "yalidine")) throw Object.assign(new Error("duplicate"), { status: 422 });
    db().customCompanies = names;
    for (const k of Object.keys(db().trackingUrls)) if (!["manual", "yalidine", ...ids].includes(k)) delete db().trackingUrls[k];
    return this.getDelivery("");
  },
  async getStoreBrand() {
    return db().brand;
  },
  async saveStoreBrand(_t, input) {
    db().brand = input;
  },
  async setTrackingUrls(_t, urls) {
    for (const [k, v] of Object.entries(urls)) {
      if (v && (!/^https:\/\/\S+$/.test(v) || !v.includes("{tracking}"))) throw Object.assign(new Error("invalid link"), { status: 422 });
      if (v) db().trackingUrls[k] = v;
      else delete db().trackingUrls[k];
    }
    return mockApi.getDelivery("");
  },
  async setDelivery(_t, provider) {
    if (!["manual", "yalidine"].includes(provider)) throw Object.assign(new Error("unknown"), { status: 422 });
    db().deliveryProvider = provider;
    return this.getDelivery("");
  },
  async refreshTracking(_t, id) {
    const o = orderById(id);
    o.deliveryStatus = "in_transit";
    return "in_transit";
  },
  async setFreeShipping(_t, over) {
    db().freeShippingOver = over;
  },
  async listDiscountCodes() {
    return db().codes;
  },
  async saveDiscountCode(_t, id, input) {
    const d = db();
    const code = input.code.trim().toUpperCase();
    if (d.codes.some((c) => c.code === code && c.id !== id)) throw fail(409, "This value already exists");
    const base = { code, kind: input.kind, value: input.value, minSubtotal: input.minSubtotal ?? 0, maxUses: input.maxUses ?? null, startsAt: input.startsAt ?? null, endsAt: input.endsAt ?? null, isActive: input.isActive ?? true };
    const existing = id ? d.codes.find((c) => c.id === id) : undefined;
    if (id && !existing) throw fail(404, "Discount code not found");
    const row = existing ? Object.assign(existing, base) : { id: newId("dc"), usedCount: 0, ...base };
    if (!existing) d.codes.unshift(row);
    return row;
  },
  async deleteDiscountCode(_t, id) {
    db().codes = db().codes.filter((c) => c.id !== id);
  },
  async listPages() {
    return db().pages;
  },
  async savePage(_t, slug, input) {
    const page = db().pages.find((p) => p.slug === slug);
    if (!page) throw fail(404, "Page not found");
    return Object.assign(page, { ...input, updatedAt: new Date().toISOString() });
  },
  async getWhatsappMessages() {
    return db().whatsapp;
  },
  async saveWhatsappMessages(_t, input) {
    db().whatsapp = input;
  },
  async getOrderSettings() {
    return { pendingHours: mockPendingHours };
  },
  async saveOrderSettings(_t, input) {
    mockPendingHours = input.pendingHours;
    return { pendingHours: mockPendingHours };
  },
  async getStoreInfo() {
    return db().storeInfo;
  },
  async saveStoreInfo(_t, input) {
    db().storeInfo = input;
  },
  async getWhyUs() {
    return db().whyUs;
  },
  async saveWhyUs(_t, input) {
    db().whyUs = input;
  },
  async listHomeCards() {
    return db().homeCards;
  },
  async saveHomeCard(_t, id, input) {
    const d = db();
    const t = (v?: { ar?: string; fr?: string; en?: string }) => ({ ar: v?.ar ?? "", fr: v?.fr ?? "", en: v?.en ?? "" });
    const base = { title: t(input.title), subtitle: t(input.subtitle), imageUrl: input.imageUrl, href: input.href ?? null, isActive: input.isActive ?? true };
    const existing = id ? d.homeCards.find((c) => c.id === id) : undefined;
    if (id && !existing) throw fail(404, "Card not found");
    const row = existing ? Object.assign(existing, base) : { id: newId("hc"), ...base };
    if (!existing) d.homeCards.push(row);
    return row;
  },
  async deleteHomeCard(_t, id) {
    db().homeCards = db().homeCards.filter((c) => c.id !== id);
  },
  async moveHomeCard(_t, id, direction) {
    move(db().homeCards, id, direction);
  },
  async listLooks() {
    return db().looks;
  },
  async saveLook(_t, id, input) {
    const d = db();
    const t = (v?: { ar?: string; fr?: string; en?: string }) => ({ ar: v?.ar ?? "", fr: v?.fr ?? "", en: v?.en ?? "" });
    const productIds = input.productIds ?? [];
    const priceOf = (pid: string) => Math.min(...(d.products.find((p) => p.id === pid)?.variants.map((v) => v.price) ?? [0]));
    const existing = id ? d.looks.find((l) => l.id === id) : undefined;
    if (id && !existing) throw fail(404, "Look not found");
    const base = {
      imageUrl: input.imageUrl, alt: t(input.alt), collectionId: input.collectionId ?? null, productIds, isPublished: input.isPublished ?? true,
      name: input.name !== undefined ? t(input.name) : existing?.name ?? t(),
      discountPercent: input.discountPercent !== undefined ? input.discountPercent : existing?.discountPercent ?? null,
      productColors: productIds.map((_, i) => input.productColors?.[i] ?? null),
      piecesTotal: productIds.reduce((n, pid) => n + priceOf(pid), 0),
      versions: input.versions
        ? input.versions.map((v, i) => ({ id: `${id ?? "lk"}_v${i}`, imageUrl: v.imageUrl, colors: productIds.map((_, k) => v.colors?.[k] ?? null) }))
        : existing?.versions ?? [],
    };
    const row = existing ? Object.assign(existing, base) : { id: newId("lk"), ...base };
    if (!existing) d.looks.push(row);
    return row;
  },
  async deleteLook(_t, id) {
    db().looks = db().looks.filter((l) => l.id !== id);
  },
  async moveLook(_t, id, direction) {
    move(db().looks, id, direction);
  },
  async getNewsletter() {
    return db().newsletter;
  },
  async saveNewsletter(_t, input) {
    db().newsletter = input;
  },
  async listSubscribers() {
    return { total: db().subscribers.length, items: db().subscribers };
  },
  async deleteSubscriber(_t, id) {
    db().subscribers = db().subscribers.filter((x) => x.id !== id);
  },
  async listSlides() {
    return db().slides;
  },
  async saveSlide(_t, id, input) {
    const d = db();
    const t = (v?: { ar?: string; fr?: string; en?: string }) => ({ ar: v?.ar ?? "", fr: v?.fr ?? "", en: v?.en ?? "" });
    const base = { title: t(input.title), subtitle: t(input.subtitle), imageUrl: input.imageUrl, collectionId: input.collectionId ?? null, linkUrl: input.linkUrl ?? null, isActive: input.isActive ?? true, startsAt: input.startsAt ?? null, endsAt: input.endsAt ?? null };
    const existing = id ? d.slides.find((s) => s.id === id) : undefined;
    if (id && !existing) throw fail(404, "Slide not found");
    const row = existing ? Object.assign(existing, base) : { id: newId("sl"), ...base };
    if (!existing) d.slides.push(row);
    return row;
  },
  async deleteSlide(_t, id) {
    db().slides = db().slides.filter((s) => s.id !== id);
  },
  async moveSlide(_t, id, direction) {
    move(db().slides, id, direction);
  },
  async listSizeGuides() {
    const d = db();
    return d.sizeGuides.map((g) => ({ ...g, usedBy: { categories: d.categories.filter((c) => c.sizeGuideId === g.id).length, products: d.products.filter((p) => p.sizeGuideId === g.id).length } }));
  },
  async saveSizeGuide(_t, id, input) {
    const d = db();
    if (input.rows.some((r, i) => input.rows.findIndex((x) => x.size.trim().toLowerCase() === r.size.trim().toLowerCase()) !== i)) throw Object.assign(fail(422, "Each size can appear only once"), { code: "duplicate_size" });
    const empty = { ar: "", fr: "", en: "" };
    const base = {
      name: input.name, unit: input.unit, title: input.title ?? empty, intro: input.intro ?? empty, howToMeasure: input.howToMeasure ?? empty, fitNote: input.fitNote ?? empty, imageUrl: input.imageUrl ?? null,
      columns: input.columns.map((c) => ({ key: c.key, label: c.label ?? empty })),
      rows: input.rows.map((r) => ({ size: r.size, values: r.values, heightMin: r.heightMin ?? null, heightMax: r.heightMax ?? null, weightMin: r.weightMin ?? null, weightMax: r.weightMax ?? null })),
    };
    const existing = id ? d.sizeGuides.find((g) => g.id === id) : undefined;
    if (id && !existing) throw fail(404, "Size guide not found");
    const row = existing ? Object.assign(existing, base) : { id: newId("sg"), ...base };
    if (!existing) d.sizeGuides.push(row);
    return (await mockApi.listSizeGuides("")).find((g) => g.id === row.id)!;
  },
  async deleteSizeGuide(_t, id) {
    const d = db();
    d.sizeGuides = d.sizeGuides.filter((g) => g.id !== id);
    for (const c of d.categories) if (c.sizeGuideId === id) c.sizeGuideId = null;
    for (const p of d.products) if (p.sizeGuideId === id) p.sizeGuideId = null;
  },
  async moveSizeGuide(_t, id, direction) {
    move(db().sizeGuides, id, direction);
  },
  async getTracking() {
    const t = db().tracking;
    return { ...t, meta: { ...t.meta, serverReady: false }, tiktok: { ...t.tiktok, serverReady: false } };
  },
  async saveTracking(_t, input) {
    db().tracking = { ...input, meta: { ...input.meta, testEventCode: input.meta.testEventCode ?? "" }, tiktok: { ...input.tiktok, testEventCode: input.tiktok.testEventCode ?? "" }, consent: { required: input.consent.required, text: input.consent.text ?? { ar: "", fr: "", en: "" } } };
    return mockApi.getTracking("");
  },
  async testTracking(_t, platform) {
    const t = db().tracking[platform];
    if (!t.testEventCode) throw Object.assign(fail(422, "Add the test event code first"), { code: "test_code_required" });
    return { ok: false, error: "No server token in mock mode" };
  },

  async listBrands() {
    return db().brands;
  },
  async saveBrand(_t, input) {
    const brands = db().brands;
    const brand: AdminBrand = { id: input.id ?? newId("b"), name: input.name, logoUrl: input.logoUrl, href: input.href, isActive: input.isActive };
    const i = brands.findIndex((b) => b.id === brand.id);
    if (i >= 0) brands[i] = brand;
    else brands.push(brand);
    return brand;
  },
  async deleteBrand(_t, id) {
    db().brands = db().brands.filter((b) => b.id !== id);
  },
  async moveBrand(_t, id, direction) {
    const brands = db().brands;
    const i = brands.findIndex((b) => b.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= brands.length) return;
    [brands[i], brands[j]] = [brands[j]!, brands[i]!];
  },
  async getBrandsStrip() {
    return db().strip;
  },
  async saveBrandsStrip(_t, settings) {
    db().strip = settings;
  },

  async listOffers() {
    return db().offers;
  },
  async saveOffer(_t, input) {
    const offers = db().offers;
    const offer: AdminOffer = { ...input, id: input.id ?? newId("o") };
    const i = offers.findIndex((o) => o.id === offer.id);
    if (i >= 0) offers[i] = offer;
    else offers.unshift(offer);
    return offer;
  },
  async deleteOffer(_t, id) {
    db().offers = db().offers.filter((o) => o.id !== id);
  },

  async getSalePage() {
    return db().sale;
  },
  async saveSalePage(_t, settings) {
    db().sale = settings;
  },

  async getSiteContent() {
    return db().site;
  },
  async saveSiteContent(_t, content) {
    db().site = content;
  },

  async uploadImage(_t, file) {
    // Mock only: keep the image inline. The real API stores it in Supabase Storage and returns its URL.
    const buf = Buffer.from(await file.arrayBuffer());
    return `data:${file.type || "image/png"};base64,${buf.toString("base64")}`;
  },

  async forgotPassword() {},
  async resetPassword() {
    return { email: MOCK_CREDENTIALS.email };
  },
  async login(email, password) {
    if (email.trim().toLowerCase() !== MOCK_CREDENTIALS.email || password !== MOCK_CREDENTIALS.password) return "invalid";
    return { accessToken: "mock-token", expiresIn: 60 * 60 * 8, user: { id: "u_mock", email: MOCK_CREDENTIALS.email, role: "admin" } };
  },
  async getTopProducts() {
    return overview.topProducts;
  },
  async getLowStockProducts() {
    const by = new Map<string, Overview["lowStock"]>();
    for (const v of overview.lowStock) by.set(v.productName, [...(by.get(v.productName) ?? []), v]);
    return [...by].map(([name, vs]) => ({ productId: name, name, image: vs[0]!.image, lowVariants: vs.length, soldOutVariants: vs.filter((v) => v.stock === 0).length, minStock: Math.min(...vs.map((v) => v.stock)) }));
  },
  async getStockLeft(_t, productId) {
    return overview.lowStock.filter((v) => v.productName === productId).map((v) => ({ variantId: v.variantId, color: v.color, size: v.size, stock: v.stock }));
  },
  async getOverview() {
    // Counts follow the in-memory orders, so confirming or cancelling in mock mode is reflected here.
    const orders = db().orders;
    const live = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
    const sum = live.reduce((n, o) => n + o.total, 0);
    const byStatus = { pending: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0, returned: 0 };
    for (const o of orders) byStatus[o.status]++;
    return { ...overview, topProducts: [], lowStock: [], newOrdersToday: orders.length, revenue: { today: sum, week: sum, month: sum }, revenueLast7Days: [...overview.revenueLast7Days.slice(0, 6), sum], ordersByStatus: byStatus };
  },
};
