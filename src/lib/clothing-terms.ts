/**
 * Arabic → French / English for clothing-store names ("أحذية رجالية" → "Chaussures homme" / "Men's shoes").
 * A dictionary, not a machine translator: it only answers when every word is known, so it never
 * invents a wrong word. Arabic spellings are folded first (أ/إ/آ → ا, ة → ه, ى → ي, no tashkeel, no "ال").
 */

type Term = { fr: string; en: string };
/** `frPl` / `frFemPl`: the French adjective agreed with a plural (feminine) item name. */
type Modifier = Term & { kind: "gender" | "material" | "season" | "style"; frPl?: string; frFemPl?: string };

/** Item names, written as category names (plural). Several Arabic spellings each, including Algerian ones. */
const NOUNS: [string[], Term][] = [
  [["ملابس", "لباس", "البسه", "حوايج", "قش"], { fr: "Vêtements", en: "Clothing" }],
  [["ملابس خارجيه"], { fr: "Vêtements d'extérieur", en: "Outerwear" }],
  [["ملابس رياضيه", "لباس رياضي"], { fr: "Vêtements de sport", en: "Sportswear" }],
  [["ملابس داخليه"], { fr: "Sous-vêtements", en: "Underwear" }],
  [["ملابس نوم", "بيجامه", "بيجامات", "بيجاما", "منامه"], { fr: "Pyjamas", en: "Pyjamas" }],
  [["ملابس سباحه", "مايوه", "مايوهات", "لباس بحر"], { fr: "Maillots de bain", en: "Swimwear" }],
  [["قميص", "قمصان", "شميز", "شوميز", "شميزات"], { fr: "Chemises", en: "Shirts" }],
  [["تيشيرت", "تيشرت", "تي شيرت", "تيشيرتات", "تيشرتات", "تريكو", "تيشورت"], { fr: "T-shirts", en: "T-shirts" }],
  [["بولو", "بولوهات"], { fr: "Polos", en: "Polos" }],
  [["توب", "توبات"], { fr: "Tops", en: "Tops" }],
  [["بلوزه", "بلوزات", "بلايز"], { fr: "Blouses", en: "Blouses" }],
  [["كنزه", "كنزات", "بلوفر", "بلوفرات", "سويتر", "سويترات", "بول", "تريكو صوف"], { fr: "Pulls", en: "Sweaters" }],
  [["هودي", "هوديات", "هوديز", "سويت بكابوشه", "كابوشون"], { fr: "Sweats à capuche", en: "Hoodies" }],
  [["سويت", "سويتات", "سويت شيرت", "سويتشيرت", "سويتشيرتات"], { fr: "Sweats", en: "Sweatshirts" }],
  [["كارديغان", "كارديجان", "جيلي صوف"], { fr: "Cardigans", en: "Cardigans" }],
  [["جيلي", "جيليات", "صدريه", "صديري"], { fr: "Gilets", en: "Vests" }],
  [["جاكيت", "جاكيتات", "جاكت", "جواكت", "فيسته", "فيست", "بلوزون", "بلوزونات"], { fr: "Vestes", en: "Jackets" }],
  [["دودون", "دودونات", "جاكيت منفوخ", "دوبل فاس"], { fr: "Doudounes", en: "Puffer jackets" }],
  [["معطف", "معاطف", "مانطو", "مانطوات", "مونطو", "كبوط", "كابوت"], { fr: "Manteaux", en: "Coats" }],
  [["تريينش", "ترنش", "ترانش"], { fr: "Trench-coats", en: "Trench coats" }],
  [["بدله", "بدلات", "كوستيم", "كوستيمات", "طقم رسمي"], { fr: "Costumes", en: "Suits" }],
  [["بليزر", "بليزرات"], { fr: "Blazers", en: "Blazers" }],
  [["بدله رياضيه", "بدلات رياضيه", "طقم رياضي", "جوقينغ", "جوقينق", "جوغينغ", "سيرفات", "سورفات", "سورفاتمو"], { fr: "Survêtements", en: "Tracksuits" }],
  [["طقم", "اطقم", "انسومبل", "انسامبل"], { fr: "Ensembles", en: "Sets" }],
  [["سروال", "سراويل", "بنطلون", "بنطلونات", "بنطال", "بناطيل", "بانطلون", "سروالات"], { fr: "Pantalons", en: "Trousers" }],
  [["جينز", "دجين", "جين", "جينزات"], { fr: "Jeans", en: "Jeans" }],
  [["شينو", "تشينو"], { fr: "Chinos", en: "Chinos" }],
  [["كارغو", "كارجو"], { fr: "Cargos", en: "Cargo pants" }],
  [["شورت", "شورتات", "شورط", "بيرمودا"], { fr: "Shorts", en: "Shorts" }],
  [["ليقنز", "ليغينغ", "ليجنز", "ليقينغ", "كولون"], { fr: "Leggings", en: "Leggings" }],
  [["تنوره", "تنورات", "جيب", "جيبه", "جيبات", "جوبه"], { fr: "Jupes", en: "Skirts" }],
  [["فستان", "فساتين", "روبه", "روبات", "روب"], { fr: "Robes", en: "Dresses" }],
  [["فستان سهره", "فساتين سهره", "روبه سواريه", "سواريه"], { fr: "Robes de soirée", en: "Evening dresses" }],
  [["عبايه", "عبايات", "عباءه", "عباءات"], { fr: "Abayas", en: "Abayas" }],
  [["جلابه", "جلابيه", "جلابيات", "جلابات", "جلابة"], { fr: "Djellabas", en: "Djellabas" }],
  [["قفطان", "قفاطين"], { fr: "Caftans", en: "Kaftans" }],
  [["قندوره", "قنادر", "قندورات", "ڨندوره"], { fr: "Gandouras", en: "Gandouras" }],
  [["كاراكو"], { fr: "Karakous", en: "Karakous" }],
  [["حجاب", "حجابات", "خمار", "خمارات", "شيله"], { fr: "Hijabs", en: "Hijabs" }],
  [["جوارب", "جورب", "تقاشير", "تقشير", "شوسات", "شوسيت"], { fr: "Chaussettes", en: "Socks" }],
  [["حذاء", "احذيه", "صباط", "سباط", "صبابط", "سبابط", "شوسور", "حذايات"], { fr: "Chaussures", en: "Shoes" }],
  [["حذاء رياضي", "احذيه رياضيه", "سنيكرز", "سنيكر", "باسكات", "باسكيت", "سبادري", "سبادرينات", "اسبادري"], { fr: "Baskets", en: "Sneakers" }],
  [["حذاء كلاسيكي", "احذيه كلاسيكيه", "صباط كلاسيك"], { fr: "Chaussures de ville", en: "Dress shoes" }],
  [["موكاسان", "موكاسين"], { fr: "Mocassins", en: "Loafers" }],
  [["صندل", "صنادل", "صندله", "صندلات", "صنداله"], { fr: "Sandales", en: "Sandals" }],
  [["شبشب", "شباشب", "نعال", "نعل", "صلاكه", "شلاكه", "شلاكات", "كلاكيت"], { fr: "Claquettes", en: "Slides" }],
  [["بوت", "بوط", "بوتات", "جزمه", "جزمات", "احذيه طويله"], { fr: "Bottes", en: "Boots" }],
  [["بوتين", "بوتينات"], { fr: "Bottines", en: "Ankle boots" }],
  [["كعب", "كعب عالي", "احذيه بكعب"], { fr: "Talons", en: "Heels" }],
  [["حقيبه", "حقائب", "حقايب", "صاك", "ساك", "صاكات", "شنطه", "شنط"], { fr: "Sacs", en: "Bags" }],
  [["حقيبه ظهر", "حقائب ظهر", "صاك ضهر", "صاك ظهر", "كارطابل"], { fr: "Sacs à dos", en: "Backpacks" }],
  [["حقيبه يد", "حقائب يد", "صاك يد"], { fr: "Sacs à main", en: "Handbags" }],
  [["محفظه", "محافظ", "بزطام", "بوزطام", "بورتفاي"], { fr: "Portefeuilles", en: "Wallets" }],
  [["حزام", "احزمه", "سنتوره", "سانتوره", "سمطه", "سمطات"], { fr: "Ceintures", en: "Belts" }],
  [["قبعه", "قبعات", "كاسكيت", "كاسكيطه", "كاسكات", "كاسكيتات", "كاب"], { fr: "Casquettes", en: "Caps" }],
  [["طاقيه", "طواقي", "بوني", "بونيه", "قبعه صوف"], { fr: "Bonnets", en: "Beanies" }],
  [["نظارات", "نظاره", "نظارات شمسيه", "نظاره شمسيه", "لونات"], { fr: "Lunettes de soleil", en: "Sunglasses" }],
  [["ساعه", "ساعات", "مونتر", "مونترات"], { fr: "Montres", en: "Watches" }],
  [["اكسسوارات", "اكسسوار", "اكسيسوارات", "لواحق", "مكملات"], { fr: "Accessoires", en: "Accessories" }],
  [["مجوهرات", "حلي", "بيجو", "بيجوتري"], { fr: "Bijoux", en: "Jewelry" }],
  [["وشاح", "اوشحه", "شال", "شالات", "كاشكول", "كاشكولات", "ايشارب"], { fr: "Écharpes", en: "Scarves" }],
  [["قفازات", "قفاز", "قانتي", "ڨانتي", "ڨونتي", "قونتي"], { fr: "Gants", en: "Gloves" }],
  [["ربطه عنق", "كرافاته", "كرافات", "كرافاطه"], { fr: "Cravates", en: "Ties" }],
  [["رجال", "رجل", "رجالي", "رجاليه", "ذكور", "اوم"], { fr: "Homme", en: "Men" }],
  [["نساء", "نسا", "امراه", "نسائي", "نسائيه", "سيدات", "فام"], { fr: "Femme", en: "Women" }],
  [["اطفال", "طفل", "اولاد صغار", "انفون", "صغار"], { fr: "Enfant", en: "Kids" }],
  [["اولاد", "ولد", "ولادي", "صبيان", "غارسون"], { fr: "Garçon", en: "Boys" }],
  [["بنات", "بنت", "بناتي", "فتيات", "فيي"], { fr: "Fille", en: "Girls" }],
  [["رضع", "رضيع", "بيبي", "بيبيات", "مواليد"], { fr: "Bébé", en: "Baby" }],
  [["جديد", "جديده", "وصل حديثا", "وصل جديد", "نوفوتي", "الجديد"], { fr: "Nouveautés", en: "New in" }],
  [["تخفيضات", "تخفيض", "صولد", "صولدات", "عروض", "تنزيلات", "برومو"], { fr: "Soldes", en: "Sale" }],
  [["الاكثر مبيعا", "اكثر مبيعا", "الاكثر طلبا", "بست سيلر"], { fr: "Meilleures ventes", en: "Best sellers" }],
  [["كاجوال", "كاجول", "كازوال"], { fr: "Casual", en: "Casual" }],
  [["كلاسيك", "كلاسيكي"], { fr: "Classique", en: "Classic" }],
  [["شتاء", "شتوي", "الشتاء"], { fr: "Hiver", en: "Winter" }],
  [["صيف", "صيفي", "الصيف"], { fr: "Été", en: "Summer" }],
  [["اعراس", "عرس", "مناسبات", "افراح"], { fr: "Cérémonie", en: "Occasion wear" }],
];

/** Words that describe an item ("رجالية", "جلد", "شتوية"). In French they follow the item, in English they come first. */
const MODIFIERS: [string[], Modifier][] = [
  [["رجالي", "رجاليه", "رجال", "للرجال", "رجالية", "ذكوري"], { kind: "gender", fr: "homme", en: "Men's" }],
  [["نسائي", "نسائيه", "نساء", "للنساء", "نسائية", "نسا", "للنسا"], { kind: "gender", fr: "femme", en: "Women's" }],
  [["اطفال", "للاطفال", "ولادي", "صغار"], { kind: "gender", fr: "enfant", en: "Kids'" }],
  [["اولاد", "للاولاد", "ولد", "صبياني"], { kind: "gender", fr: "garçon", en: "Boys'" }],
  [["بناتي", "بنات", "للبنات", "بنت"], { kind: "gender", fr: "fille", en: "Girls'" }],
  [["رضع", "للرضع", "بيبي"], { kind: "gender", fr: "bébé", en: "Baby" }],
  [["جلد", "جلدي", "جلديه", "من جلد", "cuir", "كوير"], { kind: "material", fr: "en cuir", en: "Leather" }],
  [["صوف", "صوفي", "صوفيه", "من صوف", "لاين"], { kind: "material", fr: "en laine", en: "Wool" }],
  [["قطن", "قطني", "قطنيه", "من قطن", "كوطون"], { kind: "material", fr: "en coton", en: "Cotton" }],
  [["جينز", "دجين", "جين"], { kind: "material", fr: "en jean", en: "Denim" }],
  [["كتان", "لين"], { kind: "material", fr: "en lin", en: "Linen" }],
  [["حرير", "حريري", "حريريه"], { kind: "material", fr: "en soie", en: "Silk" }],
  [["مخمل", "قطيفه", "فلور"], { kind: "material", fr: "en velours", en: "Velvet" }],
  [["شتوي", "شتويه", "للشتاء", "شتاء"], { kind: "season", fr: "d'hiver", en: "Winter" }],
  [["صيفي", "صيفيه", "للصيف", "صيف"], { kind: "season", fr: "d'été", en: "Summer" }],
  [["رياضي", "رياضيه", "سبور"], { kind: "style", fr: "de sport", en: "Sports" }],
  [["كلاسيكي", "كلاسيكيه", "كلاسيك"], { kind: "style", fr: "classique", frPl: "classiques", en: "Classic" }],
  [["كاجوال", "كاجول"], { kind: "style", fr: "casual", en: "Casual" }],
  [["سهره", "سواريه"], { kind: "style", fr: "de soirée", en: "Evening" }],
  [["تقليدي", "تقليديه", "بلدي", "بلديه"], { kind: "style", fr: "traditionnel", frPl: "traditionnels", frFemPl: "traditionnelles", en: "Traditional" }],
];

/** Same folding as the store's search: lower-case, no tashkeel / tatweel, one form of alef, ta marbuta, ya. */
export function foldArabic(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[ڨگ]/g, "ق")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "الجاكيتات" → "جاكيتات", "للرجال" stays (it is listed as is), "والصنادل" → "صنادل". */
const stripArticle = (w: string) => (w.length > 4 && /^(وال|بال|فال)/.test(w) ? w.slice(3) : w.length > 3 && w.startsWith("ال") ? w.slice(2) : w);
const fold = (s: string) => foldArabic(s).split(" ").map(stripArticle).join(" ");
/** Key of an Arabic name in the learned translations (spelling variants and "ال" give the same key). */
export const termKey = fold;

/** Translations the owner taught the dashboard, by `termKey` of the Arabic name. */
export type Learned = Map<string, Term>;
export const learnedFrom = (terms: { ar: string; fr: string; en: string }[]): Learned => new Map(terms.map((t) => [termKey(t.ar), { fr: t.fr, en: t.en }]));

const index = <T,>(list: [string[], T][]) => {
  const m = new Map<string, T>();
  for (const [keys, v] of list) for (const k of keys) m.set(fold(k), v);
  return m;
};
const NOUN = index(NOUNS);
const MOD = index(MODIFIERS);
const MAX_WORDS = 4;

/** French item names that are feminine (for adjective agreement). */
const FEMININE = /^(Chemises|Blouses|Vestes|Doudounes|Robes|Jupes|Abayas|Djellabas|Gandouras|Chaussures|Baskets|Sandales|Claquettes|Bottes|Bottines|Chaussettes|Ceintures|Casquettes|Lunettes|Montres|Écharpes|Cravates)/;
const frWord = (m: Modifier, noun: string) =>
  noun.endsWith("s") ? (FEMININE.test(noun) ? (m.frFemPl ?? m.frPl ?? m.fr) : (m.frPl ?? m.fr)) : m.fr;

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const lowerFirst = (s: string) => (s.length > 1 && s[1] !== s[1]!.toUpperCase() ? s[0]!.toLowerCase() + s.slice(1) : s);

/** One part without "و": the longest known item name first, then only known describing words. */
function part(words: string[], learned?: Learned): Term | null {
  for (let n = Math.min(MAX_WORDS, words.length); n >= 1; n--) {
    const phrase = words.slice(0, n).join(" ");
    // A name the owner taught wins over the built-in word.
    const noun = learned?.get(phrase) ?? NOUN.get(phrase);
    if (!noun) continue;
    const mods: Modifier[] = [];
    let i = n;
    while (i < words.length) {
      let found = false;
      for (let m = Math.min(2, words.length - i); m >= 1; m--) {
        const mod = MOD.get(words.slice(i, i + m).join(" "));
        if (mod) {
          mods.push(mod);
          i += m;
          found = true;
          break;
        }
      }
      if (!found) {
        // A second item name joined without "و" ("قمصان بولو") is not guessed.
        if (words[i] === "من" || words[i] === "ب") {
          i++;
          continue;
        }
        return null;
      }
    }
    if (!mods.length) return noun;
    // French: "Chaussures de sport homme" (style/material/season, then who it is for).
    const order = (k: Modifier["kind"]) => ({ style: 0, material: 1, season: 2, gender: 3 })[k];
    const frMods = [...mods].sort((a, b) => order(a.kind) - order(b.kind)).map((m) => frWord(m, noun.fr));
    // English: "Men's leather jackets" (who it is for, then season, material, style).
    const enMods = [...mods].sort((a, b) => order(b.kind) - order(a.kind)).map((m) => m.en);
    return {
      fr: noun.fr ? [noun.fr, ...frMods].join(" ") : "",
      en: !noun.en ? "" : cap([enMods[0]!, ...enMods.slice(1).map((m) => lowerFirst(m)), lowerFirst(noun.en)].join(" ")),
    };
  }
  return null;
}

/**
 * French and English for an Arabic name made of known clothing words, or null when one word is unknown
 * (the owner then writes them). Parts joined by "و" are translated one by one ("قمصان وبلوزات" →
 * "Chemises et blouses" / "Shirts & blouses"); a describing word belongs to its own part only.
 */
export function translateClothing(arabic: string, learned?: Learned): Term | null {
  if (!/[\u0600-\u06FF]/.test(arabic)) return null;
  const whole = learned?.get(fold(arabic));
  if (whole) return whole;
  // Commas are split before folding, which turns punctuation into spaces.
  const parts = arabic
    .split(/[،,&؛;/+]/)
    .flatMap((chunk) => fold(chunk).split(/\s+و(?=\S)|\s+و\s+/))
    .map((p) => p.trim())
    .filter(Boolean);
  const out: Term[] = [];
  for (const p of parts) {
    const r = part(p.split(" ").map(stripArticle), learned);
    if (!r) return null;
    out.push(r);
  }
  if (!out.length) return null;
  // A learned name may have only one language: then that language stays empty for the whole name.
  const join = (k: "fr" | "en", sep: string, last: string) =>
    out.some((t) => !t[k]) ? "" : out.map((t, i) => (i ? lowerFirst(t[k]) : t[k])).join(out.length > 2 ? ", " : sep).replace(/, ([^,]+)$/, `${last}$1`);
  return { fr: join("fr", " et ", " et "), en: join("en", " & ", " & ") };
}
