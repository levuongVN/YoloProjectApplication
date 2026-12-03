import { Box, FlipVertical2, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { DialogFrame } from "../../components/ui/DialogFrame";
import { clamp } from "./engine/math";
import { initialCamera } from "./engine/renderer";
import { hotspots, leafStates, type Hotspot } from "./hotspots";
import { LeafViewport } from "./LeafViewport";
import type { LeafState } from "./types";

export default function LeafInspector({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<LeafState>("early-blight");
  const [camera, setCamera] = useState(initialCamera);
  const [selected, setSelected] = useState<Hotspot>();
  const [expanded, setExpanded] = useState(false);
  const below = camera.phi > Math.PI / 2;
  const reset = () => { setCamera(initialCamera); setSelected(undefined); };
  const zoom = (change: number) => setCamera((current) => ({ ...current, radius: clamp(current.radius + change, 2.25, 6.2) }));
  const flip = () => {
    setSelected(undefined);
    setCamera((current) => ({ ...current, phi: below ? initialCamera.phi : Math.PI - initialCamera.phi, target: initialCamera.target }));
  };
  const focus = (point: Hotspot) => {
    setSelected(point);
    setCamera((current) => ({ ...current, phi: point.side === "bottom" ? Math.PI - initialCamera.phi : initialCamera.phi }));
  };
  const viewport = (full: boolean) => (
    <>
      <div className="flex flex-wrap gap-1.5 border-y border-line bg-white px-3 py-2.5" role="group" aria-label="Trạng thái lá minh họa">
        {(Object.keys(leafStates) as LeafState[]).map((key) => (
          <button type="button" key={key} aria-pressed={state === key}
            className="min-h-9 rounded-lg bg-paper px-2.5 text-xs font-semibold text-secondary hover:bg-mist aria-pressed:bg-forest aria-pressed:text-white"
            onClick={() => { setState(key); reset(); }}>{leafStates[key]}</button>
        ))}
      </div>
      <div className={full ? "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : undefined}>
        <div className={full ? "min-w-0 md:border-r md:border-line" : undefined}>
          <div className={full ? "bg-mist sm:[@media(max-height:790px)]:mx-auto sm:[@media(max-height:790px)]:w-[min(100%,calc(57dvh*640/390))]" : undefined}>
            <LeafViewport camera={camera} state={state} points={hotspots[state]} selected={selected?.id} paused={!full && expanded}
              onChange={setCamera} onSelect={focus} />
          </div>
          <div className="flex flex-wrap items-center gap-1 border-t border-line px-2 py-2 sm:gap-1.5 sm:px-3" role="group" aria-label="Điều khiển mô hình 3D">
            <Button type="button" variant="ghost" size="icon" aria-label="Phóng to mô hình 3D" onClick={() => zoom(-0.5)} disabled={camera.radius <= 2.25}><ZoomIn /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Thu nhỏ mô hình 3D" onClick={() => zoom(0.5)} disabled={camera.radius >= 6.2}><ZoomOut /></Button>
            <Button type="button" variant="secondary" className="px-2.5 sm:px-4" onClick={reset}><RotateCcw />Đặt lại góc nhìn</Button>
            <Button type="button" variant="secondary" className="px-2.5 sm:px-4" onClick={flip}><FlipVertical2 />{below ? "Xem mặt trên" : "Xem mặt dưới"}</Button>
          </div>
        </div>
        {(!compact || full || selected) && (
          <div className={full ? "border-t border-line bg-paper p-4 md:border-t-0 md:p-5" : "border-t border-line bg-paper px-4 py-3"}>
            {full && <h3 className="mb-3 text-sm font-bold">Điểm quan sát</h3>}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Điểm quan sát">
              {hotspots[state].map((point, index) => (
                <button type="button" key={point.id} aria-pressed={selected?.id === point.id} onClick={() => focus(point)}
                  className="min-h-9 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-secondary hover:bg-mist aria-pressed:border-forest aria-pressed:text-forest">
                  {index + 1}. {point.title}
                </button>
              ))}
            </div>
            <div className={selected || full ? "mt-3 text-sm leading-6 text-secondary" : "sr-only"} aria-live="polite">
              {selected ? <><strong className="block text-ink">{selected.title}</strong>{selected.detail}</> : full ? "Chọn một điểm trên lá hoặc trong danh sách để đọc hướng dẫn quan sát." : null}
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <Dialog.Root open={expanded} onOpenChange={setExpanded}>
      <section className="panel overflow-hidden" aria-label="Trình soi lá cà chua 3D">
        <header className="flex items-center justify-between gap-3 bg-paper px-3 py-2 sm:px-4">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Box className="size-4 text-forest" aria-hidden="true" />Trình soi lá cà chua 3D</h2>
          <Dialog.Trigger asChild><Button type="button" variant="secondary" size="icon" aria-label="Mở rộng mô hình 3D"><Maximize2 /></Button></Dialog.Trigger>
        </header>
        {viewport(false)}
        <p className="border-t border-line px-4 py-3 text-xs leading-5 text-muted">Mô hình 3D minh họa triệu chứng bệnh trên lá cà chua. Kéo hoặc dùng phím mũi tên để xoay.</p>
      </section>
      <DialogFrame wide title="Trình soi lá cà chua 3D" description="Mô hình 3D minh họa triệu chứng bệnh trên lá cà chua.">
        {expanded && viewport(true)}
      </DialogFrame>
    </Dialog.Root>
  );
}
