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
    setCamera((current) => ({ ...current, phi: below ? 0.94 : 2.28, target: initialCamera.target }));
  };
  const focus = (point: Hotspot) => {
    setSelected(point);
    setCamera((current) => ({ ...current, phi: point.side === "bottom" ? 2.28 : 0.94 }));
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
      <LeafViewport camera={camera} state={state} points={hotspots[state]} selected={selected?.id}
        onChange={setCamera} onSelect={focus} />
      <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-3 py-2">
        <Button type="button" variant="ghost" size="icon" aria-label="Phóng to mô hình 3D" onClick={() => zoom(-0.5)} disabled={camera.radius <= 2.25}><ZoomIn /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Thu nhỏ mô hình 3D" onClick={() => zoom(0.5)} disabled={camera.radius >= 6.2}><ZoomOut /></Button>
        <Button type="button" variant="secondary" onClick={reset}><RotateCcw />Đặt lại góc nhìn</Button>
        <Button type="button" variant="secondary" onClick={flip}><FlipVertical2 />{below ? "Xem mặt trên" : "Xem mặt dưới"}</Button>
      </div>
      {(!compact || full || selected) && (
        <div className="border-t border-line bg-paper px-4 py-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Điểm quan sát">
            {hotspots[state].map((point, index) => (
              <button type="button" key={point.id} aria-pressed={selected?.id === point.id} onClick={() => focus(point)}
                className="min-h-9 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-secondary hover:bg-mist aria-pressed:border-forest aria-pressed:text-forest">
                {index + 1}. {point.title}
              </button>
            ))}
          </div>
          {selected && <div className="mt-3 text-sm leading-6 text-secondary" aria-live="polite"><strong className="block text-ink">{selected.title}</strong>{selected.detail}</div>}
        </div>
      )}
    </>
  );

  return (
    <Dialog.Root open={expanded} onOpenChange={setExpanded}>
      <section className="panel overflow-hidden" aria-label="Trình soi lá cà chua 3D">
        <header className="flex items-center justify-between gap-3 bg-paper px-3 py-2 sm:px-4">
          <h2 className="flex items-center gap-2 text-sm font-bold"><Box className="size-4 text-forest" aria-hidden="true" />Trình soi lá cà chua 3D</h2>
          <Dialog.Trigger asChild><Button type="button" variant="secondary" size="icon" aria-label="Mở rộng mô hình 3D"><Maximize2 /></Button></Dialog.Trigger>
        </header>
        {!expanded && viewport(false)}
        <p className="border-t border-line px-4 py-3 text-xs leading-5 text-muted">Mô hình 3D minh họa triệu chứng bệnh trên lá cà chua. Kéo hoặc dùng phím mũi tên để xoay.</p>
      </section>
      <DialogFrame wide title="Trình soi lá cà chua 3D" description="Mô hình 3D minh họa triệu chứng bệnh trên lá cà chua.">
        {expanded && viewport(true)}
      </DialogFrame>
    </Dialog.Root>
  );
}
