import { cleanRetrainStudy, cleanTestComparison, officialTestApByClass } from "./cleanRetrainComparison";
import { formatResearchPercent, modelClasses } from "./officialModel";

const metrics = [
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "map50", label: "mAP@50" },
  { key: "map5095", label: "mAP@50:95" },
] as const;

const chartMetrics = [
  { key: "map50", label: "mAP@50", color: "bg-forest" },
  { key: "map5095", label: "mAP@50:95", color: "bg-blue-600" },
] as const;

export function ModelComparison() {
  const study = cleanRetrainStudy;
  const selection = study.validationSelection;
  return (
    <section className="panel min-w-0 space-y-5 p-4 sm:p-6" aria-labelledby="medium-comparison">
      <h2 id="medium-comparison" className="section-title">So sánh các kiến trúc YOLO trong nghiên cứu</h2>
      <p className="text-sm leading-6 text-secondary">
        Bảy mô hình Medium cùng fine-tune trên {study.datasetId}. Bảng dùng {study.images} ảnh {study.split}, {study.classes} lớp,
        Ultralytics {study.ultralytics}, đầu vào {study.imageSide} px và batch {study.batch}.
        {" "}Giao thức đánh giá dùng confidence {study.evaluationConfidence.toLocaleString("vi-VN")}.
      </p>
      <p className="text-sm leading-6 text-secondary">
        Nghiên cứu khóa lựa chọn trên Validation trước Test. {selection.model} đạt mAP@50:95 {formatResearchPercent(selection.map5095)},
        tiếp theo là {selection.runnerUp} với {formatResearchPercent(selection.runnerUpMap5095)}.
        {" "}Test được dùng để báo cáo chất lượng của các mô hình sau khi khóa lựa chọn.
      </p>
      <table className="w-full table-fixed text-left text-[0.75rem] sm:text-sm">
        <caption className="pb-2 text-left font-semibold text-secondary">Kết quả trên tập Test (%)</caption>
        <colgroup><col className="w-[25%]" /><col span={4} /></colgroup>
        <thead className="border-b border-line text-secondary">
          <tr><th scope="col" className="py-2 pr-1">Mô hình</th>
            {metrics.map(({ key, label }) => <th key={key} scope="col" className="wrap-anywhere px-0.5 py-2 text-right">{label}</th>)}</tr>
        </thead>
        <tbody>
          {cleanTestComparison.map((row) => <tr key={row.model} className="border-b border-line">
            <th scope="row" className="wrap-anywhere py-2 pr-1 font-semibold">
              {row.model}{row.model === selection.model && <span className="block text-xs text-forest">Đã chọn</span>}
            </th>
            {metrics.map(({ key }) => <td key={key} className="px-0.5 py-2 text-right tabular-nums">{formatResearchPercent(row[key])}</td>)}
          </tr>)}
        </tbody>
      </table>
      <figure className="space-y-3 rounded-xl border border-line p-3 sm:p-4">
        <figcaption className="text-sm font-bold">So sánh mAP trên Test, thang từ 0 đến 100%</figcaption>
        <div aria-hidden="true">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
            {chartMetrics.map(({ key, label, color }) => <span key={key} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-sm ${color}`} />{label}
            </span>)}
          </div>
          <ol className="mt-3 space-y-3">
            {cleanTestComparison.map((row) => <li key={row.model} className="grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center">
              <p className="text-xs font-semibold">{row.model}</p>
              <div className="space-y-1">
                {chartMetrics.map(({ key, color }) => <div key={key} className="grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-2 text-xs">
                  <div className="h-2 overflow-hidden rounded-full bg-line"><div className={`h-full ${color}`} style={{ width: `${row[key] * 100}%` }} /></div>
                  <span className="text-right tabular-nums">{formatResearchPercent(row[key])}</span>
                </div>)}
              </div>
            </li>)}
          </ol>
        </div>
      </figure>
      <details className="rounded-lg border border-line px-3">
        <summary className="cursor-pointer py-2.5 text-sm font-semibold text-forest">AP@50:95 từng lớp của YOLO26-M trên Test</summary>
        <dl className="space-y-1 border-t border-line py-3 text-sm text-secondary">
          {modelClasses.map(({ id, label }) => <div key={id} className="flex items-baseline justify-between gap-2">
            <dt>{label}</dt><dd className="shrink-0 tabular-nums">{formatResearchPercent(officialTestApByClass[id])}</dd>
          </div>)}
        </dl>
      </details>
      <p className="text-xs leading-5 text-secondary">Nguồn là bảng lưu trong output notebook Clean Retrain. Các kết quả thuộc một lần chia dữ liệu và huấn luyện.
        {" "}<a href={study.notesUrl} className="font-semibold text-forest underline">Xem giao thức và đối chiếu nguồn</a>.
      </p>
    </section>
  );
}
