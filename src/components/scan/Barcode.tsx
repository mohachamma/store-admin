import { barcodeModules } from "@/lib/barcode-bars";

/** Printable barcode (black bars as SVG, crisp at any size) with the code written under it. */
export function Barcode({ code, className }: { code: string; className?: string }) {
  let modules: boolean[] = [];
  try {
    modules = barcodeModules(code).modules;
  } catch {
    return <p className="font-mono text-[8px]">{code}</p>;
  }
  const bars: { x: number; w: number }[] = [];
  for (let i = 0; i < modules.length; i++) {
    if (!modules[i]) continue;
    const start = i;
    while (modules[i + 1]) i++;
    bars.push({ x: start, w: i - start + 1 });
  }
  return (
    <div className={className}>
      <svg viewBox={`0 0 ${modules.length} 40`} preserveAspectRatio="none" className="block h-full w-full" shapeRendering="crispEdges" aria-label={code} role="img">
        <rect width={modules.length} height={40} fill="#fff" />
        {bars.map((b) => <rect key={b.x} x={b.x} y={0} width={b.w} height={40} fill="#000" />)}
      </svg>
    </div>
  );
}
