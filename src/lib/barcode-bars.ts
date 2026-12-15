/**
 * Bars of a barcode for printing labels: EAN-13 when the code is a valid EAN-13 (supplier codes and the store's own 200…),
 * otherwise Code 128 (set B: digits, capital letters and . _ -). Returns one boolean per module (true = black), quiet zones included.
 */

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map((p) => [...p].map((b) => (b === "1" ? "0" : "1")).join(""));
const G = R.map((p) => [...p].reverse().join(""));
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function ean13Check(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}
export const isEan13 = (code: string) => /^\d{13}$/.test(code) && ean13Check(code.slice(0, 12)) === Number(code[12]);

function ean13(code: string): string {
  const d = [...code].map(Number);
  const parity = PARITY[d[0]!]!;
  let s = "101";
  for (let i = 1; i <= 6; i++) s += (parity[i - 1] === "L" ? L : G)[d[i]!];
  s += "01010";
  for (let i = 7; i <= 12; i++) s += R[d[i]!];
  return `${"0".repeat(11)}${s}101${"0".repeat(7)}`;
}

// Code 128 patterns (bar, space, bar, space, bar, space widths) for values 0…105; 106 = stop.
const C128 = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
  "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
  "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
  "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
  "114131 311141 411131 211412 211214 211232 2331112"
).split(" ");

function widths(w: string): string {
  return [...w].map((n, i) => (i % 2 === 0 ? "1" : "0").repeat(Number(n))).join("");
}

function code128(code: string): string {
  const values = [...code].map((ch) => ch.charCodeAt(0) - 32);
  if (values.some((v) => v < 0 || v > 94)) throw new Error("Code 128 B: unsupported character");
  const all = [104, ...values];
  const check = all.reduce((sum, v, i) => sum + v * (i === 0 ? 1 : i), 0) % 103;
  return "0".repeat(10) + [...all, check].map((v) => widths(C128[v]!)).join("") + widths(C128[106]!) + "0".repeat(10);
}

export function barcodeModules(code: string): { kind: "ean13" | "code128"; modules: boolean[] } {
  const kind = isEan13(code) ? "ean13" : "code128";
  const bits = kind === "ean13" ? ean13(code) : code128(code);
  return { kind, modules: [...bits].map((b) => b === "1") };
}
