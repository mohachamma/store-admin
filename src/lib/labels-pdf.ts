import { barcodeModules } from "@/lib/barcode-bars";

/**
 * Barcode labels as a PDF file, made in the browser. iPhone apps added to the home screen cannot open the
 * print sheet, but they can share a file: the share sheet offers "Print" (and save / send).
 * The bars are drawn as vector rectangles (sharp at any printer resolution); the texts are drawn by the
 * browser on a canvas (Arabic shaping, any font) and placed as one image per different label.
 */

export type PdfLabel = { key: string; name: string | null; variant: string; code: string | null; price: string | null };
export type PdfSheet = "roll" | "a4";

const PT = 72 / 25.4; // points per mm
const PX = 16; // canvas pixels per mm (≈ 400 dpi)
const FONT = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
const pt = (n: number) => (n * 25.4) / 72; // font points → mm

/** Same layout as the printed labels: name, color · size, bars, code, price — centred. */
function layout(l: PdfLabel, h: number) {
  const items: { kind: "text" | "bars"; text?: string; weight?: string; family?: string; size?: number; top: number; height: number }[] = [];
  let y = 0;
  const push = (kind: "text" | "bars", height: number, extra: Partial<(typeof items)[number]> = {}, before = 0) => {
    y += before;
    items.push({ kind, top: y, height, ...extra });
    y += height;
  };
  if (l.name) push("text", pt(7) * 1.25, { text: l.name, weight: "600", family: FONT, size: pt(7) });
  if (l.variant) push("text", pt(7) * 1.25, { text: l.variant, weight: "400", family: FONT, size: pt(7) });
  if (l.code) push("bars", 11, {}, 0.8);
  if (l.code) push("text", pt(7) * 1.15, { text: l.code, weight: "400", family: MONO, size: pt(7) }, 0.8);
  if (l.price) push("text", pt(9) * 1.15, { text: l.price, weight: "700", family: FONT, size: pt(9) }, 0.6);
  const offset = Math.max(0, (h - y) / 2);
  return items.map((i) => ({ ...i, top: i.top + offset }));
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

async function textImage(l: PdfLabel, w: number, h: number): Promise<{ jpeg: Uint8Array; pw: number; ph: number }> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * PX);
  canvas.height = Math.round(h * PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const i of layout(l, h)) {
    if (i.kind !== "text" || !i.text) continue;
    ctx.font = `${i.weight} ${(i.size! * PX).toFixed(1)}px ${i.family}`;
    ctx.direction = /[\u0600-\u06FF]/.test(i.text) ? "rtl" : "ltr";
    ctx.fillText(fit(ctx, i.text, (w - 4) * PX), (w / 2) * PX, (i.top + i.height / 2) * PX);
  }
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.95));
  if (!blob) throw new Error("jpeg");
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), pw: canvas.width, ph: canvas.height };
}

/** Black bars of the code, as PDF path operators, inside the box (mm, top-left origin) of a page `pageH` mm high. */
function barsOps(code: string, x: number, top: number, w: number, h: number, pageH: number): string {
  let modules: boolean[];
  try {
    modules = barcodeModules(code).modules;
  } catch {
    return "";
  }
  const m = w / modules.length;
  const y = (pageH - top - h) * PT;
  let ops = "0 g\n";
  for (let i = 0; i < modules.length; i++) {
    if (!modules[i]) continue;
    const start = i;
    while (modules[i + 1]) i++;
    ops += `${((x + start * m) * PT).toFixed(3)} ${y.toFixed(3)} ${((i - start + 1) * m * PT).toFixed(3)} ${(h * PT).toFixed(3)} re f\n`;
  }
  return ops;
}

const enc = new TextEncoder();

/** Builds the PDF. `sheet` = one 50×30 mm page per label, or A4 pages of 3 × 8 labels (67 × 35 mm). */
export async function labelsPdf(labels: PdfLabel[], sheet: PdfSheet): Promise<Blob> {
  const roll = sheet === "roll";
  const [lw, lh] = roll ? [50, 30] : [67, 35];
  const [pw, ph] = roll ? [50, 30] : [210, 297];
  const perPage = roll ? 1 : 24;
  const origin = (i: number): [number, number] => (roll ? [0, 0] : [4 + (i % 3) * lw, 8 + Math.floor(i / 3) * lh]);

  // One image per different label (copies share it).
  const images = new Map<string, { obj: number; data: Awaited<ReturnType<typeof textImage>> }>();
  const objects: (Uint8Array | string)[] = []; // index + 1 = object number
  const add = (o: Uint8Array | string) => objects.push(o) && objects.length;
  const catalog = add(""); // filled at the end
  const pages = add("");
  const pageIds: number[] = [];

  for (const l of labels) {
    if (images.has(l.key)) continue;
    const data = await textImage(l, lw, lh);
    const head = enc.encode(`<< /Type /XObject /Subtype /Image /Width ${data.pw} /Height ${data.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.jpeg.length} >>\nstream\n`);
    const tail = enc.encode("\nendstream");
    const body = new Uint8Array(head.length + data.jpeg.length + tail.length);
    body.set(head, 0);
    body.set(data.jpeg, head.length);
    body.set(tail, head.length + data.jpeg.length);
    images.set(l.key, { obj: add(body), data });
  }

  for (let p = 0; p * perPage < labels.length; p++) {
    const chunk = labels.slice(p * perPage, (p + 1) * perPage);
    let ops = "";
    const used = new Set<number>();
    chunk.forEach((l, i) => {
      const [x, top] = origin(i);
      const img = images.get(l.key)!;
      used.add(img.obj);
      ops += `q ${(lw * PT).toFixed(3)} 0 0 ${(lh * PT).toFixed(3)} ${(x * PT).toFixed(3)} ${((ph - top - lh) * PT).toFixed(3)} cm /I${img.obj} Do Q\n`;
      const bars = layout(l, lh).find((it) => it.kind === "bars");
      if (bars && l.code) ops += barsOps(l.code, x + 2, top + bars.top, lw - 4, bars.height, ph);
    });
    const content = add(`<< /Length ${enc.encode(ops).length} >>\nstream\n${ops}endstream`);
    const xobjects = [...used].map((o) => `/I${o} ${o} 0 R`).join(" ");
    pageIds.push(
      add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${(pw * PT).toFixed(3)} ${(ph * PT).toFixed(3)}] /Resources << /XObject << ${xobjects} >> >> /Contents ${content} 0 R >>`),
    );
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pages} 0 R /ViewerPreferences << /PrintScaling /None >> >>`;
  objects[pages - 1] = `<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  const parts: Uint8Array[] = [enc.encode("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n")];
  let size = parts[0]!.length;
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(size);
    const head = enc.encode(`${i + 1} 0 obj\n`);
    const body = typeof o === "string" ? enc.encode(o) : o;
    const tail = enc.encode("\nendobj\n");
    parts.push(head, body, tail);
    size += head.length + body.length + tail.length;
  });
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  parts.push(enc.encode(`${xref}trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${size}\n%%EOF\n`));
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}
