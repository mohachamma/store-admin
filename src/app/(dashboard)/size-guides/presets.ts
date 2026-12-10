import type { MeasureKey } from "@/lib/api/types";

export const MEASURE_KEYS: Exclude<MeasureKey, "custom">[] = ["chest", "waist", "hips", "length", "shoulders", "sleeve", "inseam", "thigh", "foot", "height", "age", "eu", "uk", "us"];

export interface GridColumn { key: MeasureKey; label: { ar: string; fr: string; en: string } }
export interface GridRow { size: string; values: string[]; heightMin: string; heightMax: string; weightMin: string; weightMax: string }

const col = (key: MeasureKey): GridColumn => ({ key, label: { ar: "", fr: "", en: "" } });
const row = (size: string, values: string[], fit?: [number, number, number, number]): GridRow => ({
  size, values,
  heightMin: fit ? String(fit[0]) : "", heightMax: fit ? String(fit[1]) : "", weightMin: fit ? String(fit[2]) : "", weightMax: fit ? String(fit[3]) : "",
});

/** Ready-made starting points (typical European cm measurements); the owner adjusts them to his own garments. */
export const PRESETS: Record<"menTops" | "womenTops" | "trousers" | "shoes" | "kids", { columns: GridColumn[]; rows: GridRow[] }> = {
  menTops: {
    columns: [col("chest"), col("length"), col("shoulders"), col("sleeve")],
    rows: [
      row("S", ["88-94", "70", "44", "62"], [160, 170, 52, 64]),
      row("M", ["94-100", "72", "46", "63"], [168, 178, 62, 74]),
      row("L", ["100-106", "74", "48", "64"], [174, 184, 72, 84]),
      row("XL", ["106-112", "76", "50", "65"], [178, 190, 82, 94]),
      row("XXL", ["112-120", "78", "52", "66"], [182, 195, 92, 110]),
    ],
  },
  womenTops: {
    columns: [col("chest"), col("waist"), col("hips")],
    rows: [
      row("XS", ["78-82", "60-64", "86-90"], [150, 160, 42, 50]),
      row("S", ["82-86", "64-68", "90-94"], [155, 165, 48, 56]),
      row("M", ["86-92", "68-74", "94-100"], [160, 170, 55, 64]),
      row("L", ["92-98", "74-80", "100-106"], [163, 173, 63, 73]),
      row("XL", ["98-106", "80-88", "106-114"], [165, 176, 72, 85]),
    ],
  },
  trousers: {
    columns: [col("us"), col("waist"), col("hips"), col("inseam")],
    rows: [
      row("38", ["28", "72-75", "90-93", "80"], [165, 172, 55, 63]),
      row("40", ["30", "76-79", "94-97", "81"], [168, 176, 62, 70]),
      row("42", ["32", "80-83", "98-101", "82"], [172, 180, 69, 78]),
      row("44", ["34", "84-87", "102-105", "83"], [175, 184, 77, 86]),
      row("46", ["36", "88-92", "106-110", "84"], [178, 188, 85, 96]),
    ],
  },
  shoes: {
    columns: [col("eu"), col("uk"), col("us"), col("foot")],
    rows: [
      row("39", ["39", "6", "6.5", "24.6"]), row("40", ["40", "6.5", "7", "25.3"]), row("41", ["41", "7.5", "8", "26"]), row("42", ["42", "8", "8.5", "26.6"]),
      row("43", ["43", "9", "9.5", "27.3"]), row("44", ["44", "9.5", "10", "28"]), row("45", ["45", "10.5", "11", "28.6"]),
    ],
  },
  kids: {
    columns: [col("age"), col("height"), col("chest")],
    rows: [
      row("2A", ["2", "86-92", "52"], [86, 92, 11, 14]), row("4A", ["4", "98-104", "55"], [98, 104, 14, 18]), row("6A", ["6", "110-116", "59"], [110, 116, 18, 22]),
      row("8A", ["8", "122-128", "64"], [122, 128, 22, 27]), row("10A", ["10", "134-140", "68"], [134, 140, 27, 33]), row("12A", ["12", "146-152", "73"], [146, 152, 33, 40]), row("14A", ["14", "158-164", "79"], [158, 164, 40, 50]),
    ],
  },
};
