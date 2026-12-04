import type { ImageDimensions } from "../../components/ui/LocalImage";
import { categoryLabels } from "../../services/diseaseService";
import { formatPercent } from "../../lib/utils";
import type { Detection } from "../../types/prediction";

const colors = ["#ae420e", "#087647", "#145cab", "#6d3cc7", "#654214", "#aa2464", "#00818a", "#b33026", "#4257a5"];
const colorFor = (item: Detection) => colors[item.classId ?? -1] ?? "#34635e";
const nameFor = (item: Detection) => item.displayNameVi ?? item.className;

export function DetectionRegions({ detections, selected, onSelect }: {
  detections: Detection[]; selected: number | null; onSelect: (index: number) => void;
}) {
  if (!detections.length) return null;
  const classes = new Set(detections.map(({ className }) => className)).size;
  return (
    <section className="panel space-y-3 p-4 sm:p-5" aria-label="Các vùng phát hiện">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold">Các vùng phát hiện</h2>
        <p className="text-xs text-secondary">{detections.length} vùng · {classes} lớp</p>
      </div>
      <ul aria-label="Chọn một vùng để xem kiến thức và làm nổi bật khung" className="max-h-80 space-y-1.5 overflow-y-auto p-1">
        {detections.map((item, index) => (
          <li key={index}>
            <button type="button" aria-pressed={selected === index} onClick={() => onSelect(index)}
              className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm hover:bg-mist ${selected === index ? "border-forest bg-mist" : "border-line"}`}>
              <span className="grid size-6 shrink-0 place-items-center rounded text-xs font-bold text-white" style={{ backgroundColor: colorFor(item) }}>{index + 1}</span>
              <span className="min-w-0 flex-1 wrap-anywhere font-semibold">{nameFor(item)}
                {item.category && <small className="block text-xs font-normal text-secondary">{categoryLabels[item.category]}</small>}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{formatPercent(item.confidence)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DetectionOverlay({ detections, dimensions, selected, onSelect }: {
  detections: Detection[]; dimensions: ImageDimensions; selected: number | null; onSelect: (index: number) => void;
}) {
  const { width, height } = dimensions;
  const font = Math.min(width, height) * 0.033;
  const ordered = selected === null ? detections.map((_, index) => index)
    : [...detections.flatMap((_, index) => index === selected ? [] : [index]), selected];
  return (
    <svg aria-hidden="true" data-detection-overlay viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet"
      className="pointer-events-none absolute inset-0 size-full">
      {ordered.map((index) => {
        const item = detections[index];
        const [x1, y1, x2, y2] = item.box;
        const color = colorFor(item);
        const active = index === selected;
        const title = `${index + 1} · ${nameFor(item)} ${formatPercent(item.confidence)}`;
        const labelWidth = Math.min(width, Math.max(font * 6, [...title].length * font * .58));
        const labelX = Math.min(x1 * width, width - labelWidth);
        const labelY = Math.max(0, y1 * height - font * 1.65);
        return <g key={index} data-detection-index={index} data-selected={active}>
          <rect x={x1 * width} y={y1 * height} width={(x2 - x1) * width} height={(y2 - y1) * height}
            fill={color} fillOpacity={active ? .19 : .035} stroke="white" strokeWidth={active ? 5 : 3}
            vectorEffect="non-scaling-stroke" />
          <rect x={x1 * width} y={y1 * height} width={(x2 - x1) * width} height={(y2 - y1) * height}
            fill="transparent" stroke={color} strokeWidth={active ? 3 : 1.5} vectorEffect="non-scaling-stroke"
            className="pointer-events-auto cursor-pointer" onClick={() => onSelect(index)} />
          <rect x={labelX} y={labelY} width={labelWidth} height={font * 1.65} rx={font * .22} fill={color} />
          <text x={labelX + font * .4} y={labelY + font * 1.12} fontSize={font} fontWeight="700" fill="white">{title}</text>
        </g>;
      })}
    </svg>
  );
}
