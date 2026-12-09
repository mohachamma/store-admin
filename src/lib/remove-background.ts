/**
 * Browser-side background removal for look photos (a model standing in an outfit).
 *
 * Runs MODNet (human matting, Apache-2.0, ~7 MB quantized) with Transformers.js in the owner's browser: no server work,
 * no paid service, the photo never leaves the device until it is uploaded. The library and the model are loaded only the
 * first time it is used (the browser caches the model afterwards).
 */

type Segmenter = (image: unknown) => Promise<{ toCanvas(): HTMLCanvasElement | OffscreenCanvas }[]>;

let segmenter: Promise<Segmenter> | null = null;

function loadSegmenter(): Promise<Segmenter> {
  segmenter ??= (async () => {
    const { pipeline } = await import("@huggingface/transformers");
    return (await pipeline("background-removal", "Xenova/modnet", { dtype: "q8" })) as unknown as Segmenter;
  })().catch((e) => {
    segmenter = null; // let the next try download again (e.g. after the connection came back)
    throw e;
  });
  return segmenter;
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
 * Returns a PNG with a transparent background, trimmed around the person (a small margin is kept), so every model
 * stands on the same floor in the storefront's look stage. Throws "no_subject" when no person was found.
 */
export async function removeBackground(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const [run, { RawImage }] = await Promise.all([loadSegmenter(), import("@huggingface/transformers")]);
    const [cut] = await run(await RawImage.read(url));
    const src = cut.toCanvas() as HTMLCanvasElement;
    const ctx = src.getContext("2d");
    if (!ctx) throw new Error("canvas");
    const { data } = ctx.getImageData(0, 0, src.width, src.height);
    const box = opaqueBounds(data, src.width, src.height);
    // Almost nothing left = the model found no person: better to keep the original photo.
    if (!box || box.width * box.height < src.width * src.height * 0.02) throw new Error("no_subject");

    const pad = Math.round(Math.max(box.width, box.height) * 0.03);
    const x = Math.max(0, box.left - pad);
    const y = Math.max(0, box.top - pad);
    const w = Math.min(src.width, box.left + box.width + pad) - x;
    const h = Math.min(src.height, box.top + box.height + pad) - y;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d")?.drawImage(src, x, y, w, h, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("encode");
    const base = file.name.replace(/\.[^./\\]+$/, "") || "look";
    return new File([blob], `${base}-cutout.png`, { type: "image/png", lastModified: Date.now() });
  } finally {
    URL.revokeObjectURL(url);
  }
}
