import { useEffect, useRef, useState, type PointerEvent } from "react";
import { LeafIllustration } from "../../components/ui/LeafIllustration";
import { drawLeaf, height, projection, width } from "./engine/renderer";
import { clamp } from "./engine/math";
import type { Hotspot } from "./hotspots";
import type { Camera, LeafState } from "./types";

export function LeafViewport({ camera, state, points, selected, paused, onChange, onSelect }: {
  camera: Camera;
  state: LeafState;
  points: Hotspot[];
  selected?: string;
  paused: boolean;
  onChange: (update: (camera: Camera) => Camera) => void;
  onSelect: (hotspot: Hotspot) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [supported, setSupported] = useState(true);
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const below = camera.phi > Math.PI / 2;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (paused || !visible || !tabVisible) return;
    const frame = requestAnimationFrame(() => {
      const ctx = canvas.current?.getContext("2d");
      if (ctx) drawLeaf(ctx, camera, state);
      else setSupported(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [camera, state, paused, visible, tabVisible]);

  const rotate = (dx: number, dy: number) => onChange((current) => ({
    ...current, theta: current.theta - dx * 0.01, phi: clamp(current.phi - dy * 0.01, 0.22, Math.PI - 0.22),
  }));

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const last = drag.current;
    if (last?.id !== event.pointerId) return;
    rotate(event.clientX - last.x, event.clientY - last.y);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const view = projection(camera);
  const visiblePositions: { x: number; y: number }[] = [];
  return (
    <div className="leaf-grid relative aspect-[640/390] overflow-hidden bg-paper">
      <canvas ref={canvas} width={width * 1.25} height={Math.round(height * 1.25)} role="img" aria-label="Mô hình lá cà chua tương tác"
        tabIndex={0} className="absolute inset-0 size-full touch-none cursor-grab drop-shadow-[0_7px_10px_#1a382735] focus-visible:outline-offset-[-4px] active:cursor-grabbing"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}
        onKeyDown={(event) => {
          const offsets: Record<string, [number, number]> = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] };
          const offset = offsets[event.key];
          if (offset) {
            event.preventDefault();
            rotate(...offset);
          }
        }} />
      {!supported && <div className="pointer-events-none absolute inset-0"><LeafIllustration type={state} /><span className="absolute bottom-2 left-2 rounded bg-white px-2 py-1 text-xs text-secondary">Minh họa 2D</span></div>}
      <span className="absolute top-2.5 left-2.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-secondary">
        {below ? "Mặt dưới lá" : "Mặt trên lá"}
      </span>
      {supported && points.map((point, index) => {
        const position = view.project(point.position);
        if (!position || (point.side === "bottom") !== below ||
          position.x < 46 || position.x > width - 46 || position.y < 65 || position.y > height - 42) return null;
        if (visiblePositions.some(({ x, y }) => Math.hypot(position.x - x, position.y - y) < 90)) return null;
        visiblePositions.push(position);
        return (
          <button key={point.id} type="button" aria-label={`Soi ${point.title}`} aria-pressed={selected === point.id}
            onClick={() => onSelect(point)}
            className="absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-forest bg-white/95 text-xs font-bold text-forest shadow-md hover:bg-mist aria-pressed:bg-forest aria-pressed:text-white sm:size-10"
            style={{ left: `${position.x / width * 100}%`, top: `${position.y / height * 100}%` }}>
            {index + 1}
          </button>
        );
      })}
    </div>
  );
}
