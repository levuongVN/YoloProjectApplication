import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Link } from "react-router-dom";
import { Empty, Heading, Pagination, State, Table, cell } from "./AdminCommon";
import { date, model, number, paged, system, useAdmin } from "./adminApi";

const modelPage = paged(model);
const percent = (value: number) => new Intl.NumberFormat("vi-VN", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
const statusText = (status: string) => status === "available" ? "Khả dụng" : status === "unavailable" ? "Không khả dụng" : "Chưa kiểm tra";

export function ModelsPage() {
  const [page, setPage] = useState(1);
  const status = useAdmin("system", system);
  const registry = useAdmin("models", modelPage, { page });
  const official = status.data?.official;
  const current = status.data?.prediction;
  const evaluation = registry.data?.items.find((item) => item.name === official?.model.name && item.version === official?.model.version)?.metrics.evaluation;
  return <>
    <Heading title="Model Registry" />
    <State query={status}>{official && current && <>
      <section className="panel space-y-3 p-4 sm:p-6">
        <h2 className="font-bold">Model đang chạy</h2>
        <p className="text-lg font-bold text-forest">{current.modelReady && current.modelLoaded ? current.model?.name : "Chưa có model ONNX sẵn sàng"}</p>
        <p className="text-sm text-secondary">{current.modelReady ? current.model?.version : current.failureCode ?? "Chế độ mô phỏng"}</p>
      </section>
      <section className="panel space-y-4 p-4 sm:p-6">
        <h2 className="font-bold">Artifact chính thức · {official.model.name}</h2>
        <dl className="grid gap-3 text-sm md:grid-cols-2 xl:grid-cols-3">
          {[
            ["Tác vụ", "Object Detection"], ["Phiên bản", official.model.version],
            ["Runtime", official.runtime], ["Precision", official.precision], ["Input", `${official.inputSize} × ${official.inputSize}`],
            ["Số lớp", official.classes.length], ["Confidence", official.confidence.toFixed(2)],
            ["Class-aware NMS IoU", official.nmsIou.toFixed(2)], ["Dung lượng", `${(official.artifactBytes / 1e6).toFixed(2)} MB`],
          ].map(([key, value]) => <div key={key} className="rounded-xl bg-paper p-3"><dt className="text-secondary">{key}</dt><dd className="font-semibold">{value}</dd></div>)}
          <div className="rounded-xl bg-paper p-3 md:col-span-2 xl:col-span-3"><dt className="text-secondary">SHA-256</dt><dd><code className="break-all">{official.sha256}</code></dd></div>
        </dl>
      </section>
      {evaluation && <section className="panel space-y-3 p-4 sm:p-6" aria-label="Chỉ số thực nghiệm">
        <h2 className="font-bold">Đánh giá offline · Test</h2>
        <p className="text-sm text-secondary">Train {number.format(evaluation.trainImages)} · Validation {evaluation.validationImages} · Test {evaluation.testImages} · {official.classes.length} lớp</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Precision", evaluation.precision], ["Recall", evaluation.recall], ["mAP@50", evaluation.map50], ["mAP@50:95", evaluation.map50_95]].map(([key, value]) =>
            <div className="rounded-xl bg-paper p-3" key={key}><dt className="text-xs text-secondary">{key}</dt><dd className="text-xl font-bold text-forest">{percent(Number(value))}</dd></div>)}
        </dl>
        <a href={evaluation.source} target="_blank" rel="noreferrer" className="text-sm font-semibold text-forest underline">Nguồn báo cáo Test</a>
      </section>}
      <section className="panel space-y-3 p-4 text-sm sm:p-6">
        <h2 className="font-bold">Parity và benchmark offline</h2>
        <p>{official.parity.images} ảnh · {official.parity.matched}/{official.parity.expected} box khớp · IoU trung bình {official.parity.meanIou.toFixed(6)} · IoU thấp nhất {official.parity.minIou.toFixed(6)} · Δ confidence tối đa {official.parity.maxConfidenceDelta.toFixed(6)}</p>
        <p>{official.benchmark.machine} · {official.benchmark.date}</p>
        <p>Native median {official.benchmark.nativeMedianMs} ms · P95 {official.benchmark.nativeP95Ms} ms · Pipeline median {official.benchmark.pipelineMedianMs} ms</p>
        <a href="https://github.com/levuongVN/YoloProjectApplication/blob/4085e20b6d355d29d5c047122cc111e7782abfc6/docs/MODEL_PARITY_REPORT.md"
          target="_blank" rel="noreferrer" className="font-semibold text-forest underline">Báo cáo parity và benchmark</a>
      </section>
      <Table label="Mapping lớp YOLO26-M" headers={["ID", "Tên export", "Class key", "Tên hiển thị"]}>
        {official.classes.map((item) => <tr key={item.id}><td className={cell}>{item.id}</td><td className={cell}>{item.original}</td>
          <td className={cell}><code>{item.key}</code></td><td className={cell}>{item.label}</td></tr>)}
      </Table>
    </>}</State>
    <section className="space-y-3"><h2 className="font-bold">Các phiên bản đã đăng ký</h2>
      <State query={registry}>{registry.data && <>
        {registry.data.items.length === 0 ? <Empty>Chưa có phiên bản trong registry.</Empty> : <Table label="Model đã đăng ký" headers={["Tên", "Phiên bản", "Tác vụ", "Cờ active", "Ngày đăng ký"]}>
          {registry.data.items.map((item) => <tr key={item.id}><td className={cell}>{item.name}</td><td className={cell}>{item.version}</td>
            <td className={cell}>{item.taskType}</td><td className={cell}>{item.isActive ? "Đã đặt" : "Chưa đặt"}</td><td className={cell}>{date(item.createdAt)}</td></tr>)}
        </Table>}
        <Pagination result={registry.data} onPage={setPage} />
      </>}</State>
    </section>
  </>;
}

export function SystemPage() {
  const query = useAdmin("system", system);
  const status = query.data;
  return <>
    <Heading title="Trạng thái hệ thống"><Button variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}>Kiểm tra lại</Button></Heading>
    <State query={query}>{status && <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {[
        ["ASP.NET Core API", status.api], ["PostgreSQL", status.database],
        ["ONNX Runtime", status.prediction.modelLoaded ? "available" : "not_checked"],
        ["YOLO26-M", status.prediction.modelReady ? "available" : "unavailable"],
        ["Supabase Auth", status.auth], ["Supabase Storage", status.storage],
      ].map(([label, value]) => <div key={label} className="panel flex flex-wrap justify-between gap-2 p-5">
        <dt className="font-semibold">{label}</dt><dd className={value === "available" ? "text-forest" : "text-secondary"}>{statusText(value)}</dd>
      </div>)}
    </dl>}</State>
    {status?.prediction.failureCode && <p className="panel p-4 text-sm" role="status">Mã trạng thái model <code>{status.prediction.failureCode}</code></p>}
    <Button variant="secondary" asChild><Link to="/admin/models">Xem thông tin model</Link></Button>
  </>;
}
