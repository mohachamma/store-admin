/**
 * Browser-side background removal. Two engines, both run with Transformers.js in the owner's browser (no server work,
 * no paid service, the photo never leaves the device until it is uploaded). Library and model are loaded only the first
 * time an engine is used; the browser caches the model afterwards (in its own storage on that device).
 *
 * - "fast": MODNet (human matting, Apache-2.0, ~7 MB). Quick, works on phones, but it only knows people: it may drop a
 *   bag held in the hand, and it damages photos of a garment alone. Used for looks.
 * - "precise": BiRefNet lite, 512×512 export (MIT, ~100 MB fp16). Cuts out any foreground object (garment alone, bag,
 *   shoes) with cleaner edges; slower and memory hungry, meant for a computer. Uses the GPU (WebGPU) when the browser
 *   has it, else the CPU.
 */

export type CutoutEngine = "fast" | "precise";

type Cut = HTMLCanvasElement | OffscreenCanvas;
type Runner = (url: string) => Promise<Cut>;

const PRECISE_MODEL = "studioludens/birefnet-lite-512";
// Pinned: the files can never change under us.
const PRECISE_REVISION = "962e67969ec6acec9c19fab76acee4f5e22e990c";

const runners: Partial<Record<CutoutEngine, Promise<Runner>>> = {};

async function loadFast(): Promise<Runner> {
  const { pipeline, RawImage } = await import("@huggingface/transformers");
  const run = (await pipeline("background-removal", "Xenova/modnet", { dtype: "q8" })) as unknown as (
    image: unknown,
  ) => Promise<{ toCanvas(): Cut }[]>;
  return async (url) => {
    const [cut] = await run(await RawImage.read(url));
    return cut.toCanvas();
  };
}

async function loadPrecise(): Promise<Runner> {
  const { AutoModel, AutoProcessor, RawImage } = await import("@huggingface/transformers");
  // GPU only when it can run half precision (the model is fp16); otherwise, or if the GPU fails, the CPU (WASM).
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }) : null;
  const adapter = nav?.gpu ? await nav.gpu.requestAdapter().catch(() => null) : null;
  const load = (device: "webgpu" | "wasm") => AutoModel.from_pretrained(PRECISE_MODEL, { revision: PRECISE_REVISION, dtype: "fp16", device });
  const [model, processor] = await Promise.all([
    adapter?.features.has("shader-f16") ? load("webgpu").catch(() => load("wasm")) : load("wasm"),
    AutoProcessor.from_pretrained(PRECISE_MODEL, { revision: PRECISE_REVISION }),
  ]);
  return async (url) => {
    const image = await RawImage.read(url);
    const { pixel_values } = await processor(image);
    const { output_image } = await model({ input_image: pixel_values });
    // The model returns raw scores: sigmoid → 0..1 → alpha 0..255, then back to the photo's own size.
    const mask = await RawImage.fromTensor(output_image[0].sigmoid().mul(255).to("uint8")).resize(image.width, image.height);
    const cut = image.rgba();
    cut.putAlpha(mask);
    return cut.toCanvas() as Cut;
  };
}

function loadRunner(engine: CutoutEngine): Promise<Runner> {
  runners[engine] ??= (engine === "fast" ? loadFast() : loadPrecise()).catch((e) => {
    delete runners[engine]; // let the next try download again (e.g. after the connection came back)
    throw e;
  });
  return runners[engine];
}

/** Bounding box of the pixels whose alpha is above `threshold`, or null when the picture is empty. */
export function opaqueBounds(data: Uint8ClampedArray, width: number, height: number, threshold = 24) {
  let top = height, left = width, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > threshold) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/**
 * Returns a PNG with a transparent background. With `trim` (looks) the picture is cut down around the subject with a
 * small margin, so every model stands on the same floor in the storefront's look stage; without it (products) the
 * photo keeps its size and framing. Throws "no_subject" when nothing was found in front.
 */
export async function removeBackground(file: File, { engine = "fast", trim = true }: { engine?: CutoutEngine; trim?: boolean } = {}): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const run = await loadRunner(engine);
    const src = await run(url);
    const ctx = src.getContext("2d");
    if (!ctx) throw new Error("canvas");
    const { data } = ctx.getImageData(0, 0, src.width, src.height);
    const box = opaqueBounds(data, src.width, src.height);
    // Almost nothing left = no subject found: better to keep the original photo.
    if (!box || box.width * box.height < src.width * src.height * 0.02) throw new Error("no_subject");

    // Copy into a regular canvas (the library may hand back an OffscreenCanvas, which has no toBlob); with `trim`,
    // only the subject plus a small margin is kept.
    let [x, y, w, h] = [0, 0, src.width, src.height];
    if (trim) {
      const pad = Math.round(Math.max(box.width, box.height) * 0.03);
      x = Math.max(0, box.left - pad);
      y = Math.max(0, box.top - pad);
      w = Math.min(src.width, box.left + box.width + pad) - x;
      h = Math.min(src.height, box.top + box.height + pad) - y;
    }
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d")?.drawImage(src, x, y, w, h, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("encode");
    const base = file.name.replace(/\.[^./\\]+$/, "") || "photo";
    return new File([blob], `${base}-cutout.png`, { type: "image/png", lastModified: Date.now() });
  } finally {
    URL.revokeObjectURL(url);
  }
}
