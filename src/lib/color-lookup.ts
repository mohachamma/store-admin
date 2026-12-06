/**
 * Recognises a common color typed in Arabic, French or English (with common spellings),
 * so the product form can turn "أحمر", "rouge" or "red" into the same color key and dot.
 */
const NAMES: Record<string, string[]> = {
  black: ["black", "noir", "noire", "أسود", "سوداء", "كحل"],
  white: ["white", "blanc", "blanche", "أبيض", "بيضاء"],
  cream: ["cream", "crème", "creme", "ecru", "écru", "off white", "كريمي", "كريم"],
  beige: ["beige", "بيج", "بيجي"],
  sand: ["sand", "sable", "camel", "رملي", "جملي", "كاميل"],
  stone: ["stone", "pierre", "taupe", "حجري"],
  grey: ["grey", "gray", "gris", "grise", "رمادي", "رمادية", "رصاصي"],
  charcoal: ["charcoal", "anthracite", "dark grey", "dark gray", "gris foncé", "فحمي", "رمادي غامق"],
  navy: ["navy", "navy blue", "marine", "bleu marine", "كحلي", "أزرق داكن", "أزرق غامق"],
  blue: ["blue", "bleu", "bleue", "أزرق", "زرقاء"],
  denim: ["denim", "jean", "jeans", "جينز", "دجين"],
  red: ["red", "rouge", "أحمر", "حمراء"],
  burgundy: ["burgundy", "bordeaux", "wine", "maroon", "عنابي", "خمري", "بوردو"],
  pink: ["pink", "rose", "وردي", "زهري", "روز"],
  orange: ["orange", "برتقالي", "أورانج"],
  yellow: ["yellow", "jaune", "أصفر", "صفراء"],
  green: ["green", "vert", "verte", "أخضر", "خضراء"],
  olive: ["olive", "khaki", "kaki", "vert olive", "زيتي", "كاكي"],
  brown: ["brown", "marron", "brun", "chocolat", "chocolate", "بني", "بنية", "قهوي", "شوكولا"],
  purple: ["purple", "violet", "violette", "mauve", "بنفسجي", "موف"],
};

/** Lower-case, no accents/diacritics, one Arabic spelling for alef/hamza, ta marbuta and ya. */
export function normalizeColor(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

const INDEX = new Map<string, string>();
for (const [key, names] of Object.entries(NAMES)) for (const n of names) INDEX.set(normalizeColor(n), key);

/** The common color key for a name typed in any of the three languages, or undefined. */
export const colorKeyFromAnyLanguage = (typed: string): string | undefined => INDEX.get(normalizeColor(typed));
