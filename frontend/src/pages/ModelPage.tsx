import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import {
  formatResearchPercent, interpretation, modelClasses, officialModel, researchSources, researchSplits, scopeSummary, testMetrics,
} from "../features/model/officialModel";
import { ModelComparison } from "../features/model/ModelComparison";
import { categoryLabels } from "../services/diseaseService";

const total = researchSplits.reduce((count, split) => count + split.count, 0);
const number = new Intl.NumberFormat("vi-VN");
const splitColors = ["bg-forest", "bg-green-500", "bg-amber-400"];
const pipeline = [
  ["Ảnh đầu vào", "API kiểm tra định dạng, kích thước và giải mã ảnh."],
  ["Tiền xử lý", "Xoay theo EXIF, đổi kích thước giữ tỷ lệ, đệm nền xám và chuẩn hóa kênh RGB về khoảng 0–1."],
  ["YOLO26-M ONNX", "ONNX Runtime chạy mạng phát hiện đối tượng trên CPU."],
  ["Hậu xử lý", "Lọc ứng viên theo confidence, rồi dùng NMS theo từng lớp để bỏ khung trùng lặp."],
  ["Khung và báo cáo", "Quy đổi tọa độ về ảnh gốc. Giao diện hiển thị lớp, vùng, điểm và kiến thức liên quan."],
];

export function ModelPage() {
  return (
    <div className="shell space-y-6 py-8 sm:py-10">
      <header className="max-w-3xl">
        <h1 className="page-title">Giới thiệu mô hình AI</h1>
        <p className="mt-3 leading-7 text-secondary">Nghiên cứu ứng dụng phát hiện vùng có dấu hiệu bệnh, sinh vật gây hại và vùng lá khỏe trên ảnh lá cà chua.</p>
      </header>

      <section className="panel space-y-4 p-4 sm:p-6" aria-labelledby="model-overview">
        <h2 id="model-overview" className="section-title">Tổng quan</h2>
        <p className="text-secondary">{officialModel.name} thực hiện Object Detection với {scopeSummary}. API chạy ONNX FP32 qua ONNX Runtime CPU.</p>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="font-semibold">Phiên bản</dt><dd>{officialModel.version}</dd></div>
          <div><dt className="font-semibold">Ảnh đầu vào của mạng</dt><dd>{officialModel.inputSide} × {officialModel.inputSide} px</dd></div>
          <div><dt className="font-semibold">Ngưỡng giữ phát hiện</dt><dd>Confidence &gt; {number.format(officialModel.confidence)} · NMS IoU {number.format(officialModel.nmsIou)}</dd></div>
          <div><dt className="font-semibold">Dung lượng artifact</dt><dd>{number.format(officialModel.artifactBytes)} byte</dd></div>
        </dl>
        <p className="wrap-anywhere text-sm text-secondary">SHA-256 <code>{officialModel.sha256}</code></p>
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="panel min-w-0 space-y-4 p-4 sm:p-6" aria-labelledby="research-data">
          <h2 id="research-data" className="section-title">Dữ liệu nghiên cứu</h2>
          <figure className="space-y-3">
            <figcaption className="text-secondary">Phân chia {number.format(total)} ảnh trong Clean Retrain.</figcaption>
            <div className="flex h-4 overflow-hidden rounded-full" aria-hidden="true">
              {researchSplits.map(({ name, count }, index) => <span key={name} className={splitColors[index]} style={{ width: `${count / total * 100}%` }} />)}
            </div>
            <ul className="space-y-2 text-sm">
              {researchSplits.map(({ name, count }, index) => <li key={name} className="flex flex-wrap items-center justify-between gap-x-3">
                <span className="flex items-center gap-2"><span className={`size-3 rounded-sm ${splitColors[index]}`} aria-hidden="true" />{name}</span>
                <span className="tabular-nums">{number.format(count)} ảnh · {formatResearchPercent(count / total)}</span>
              </li>)}
            </ul>
          </figure>
        </section>
        <section className="panel min-w-0 space-y-4 p-4 sm:p-6" aria-labelledby="test-metrics">
          <h2 id="test-metrics" className="section-title">Kết quả thực nghiệm trên tập Test</h2>
          <p className="text-sm leading-6 text-secondary">Đánh giá ngoại tuyến trên {researchSplits[2].count} ảnh Test. Các chỉ số mô tả chất lượng trên tập đánh giá. Hiệu năng với ảnh thực tế phụ thuộc điều kiện chụp và mức độ giống dữ liệu nghiên cứu.</p>
          <dl className="grid gap-4 sm:grid-cols-2">
            {testMetrics.map(({ name, value, description }) => <div key={name} className="border-t border-line pt-2">
              <dt className="font-semibold">{name}</dt>
              <dd className="text-2xl font-bold tabular-nums text-forest">{formatResearchPercent(value)}</dd>
              <dd className="text-sm leading-6 text-secondary">{description}</dd>
            </div>)}
          </dl>
          <p className="text-sm text-secondary">Phiên bản triển khai {officialModel.version}. Số liệu nguồn trong <a className="font-semibold text-forest underline" href={researchSources.modelCard}>Model Card</a>.</p>
        </section>
      </div>

      <ModelComparison />

      <section className="panel space-y-4 p-4 sm:p-6" aria-labelledby="processing">
        <h2 id="processing" className="section-title">Quy trình xử lý ảnh</h2>
        <ol className="list-decimal space-y-2 pl-6 text-sm leading-6 text-secondary">
          {pipeline.map(([label, detail]) => <li key={label}><strong className="text-ink">{label}.</strong> {detail}</li>)}
        </ol>
      </section>

      <section className="panel space-y-4 p-4 sm:p-6" aria-labelledby="supported-classes">
        <h2 id="supported-classes" className="section-title">Danh sách 9 lớp nhận diện</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modelClasses.map((entry) => <li key={entry.key} className="min-w-0 rounded-lg border border-line px-3 py-2 text-sm">
            <span className="block font-semibold">{entry.label}</span>
            <span className="text-secondary">{entry.exportName} · {categoryLabels[entry.category]}</span>
          </li>)}
        </ul>
        <p className="text-sm leading-6 text-secondary">Đốm vi khuẩn (Bacterial Spot) chỉ có trong thư viện tra cứu. Một số mục trong thư viện có thể chưa được công khai.</p>
        <Button asChild variant="secondary"><Link to="/thu-vien-benh?ai=ho-tro">Mở thư viện</Link></Button>
      </section>

      <section className="panel space-y-3 p-4 sm:p-6" aria-labelledby="model-limits">
        <h2 id="model-limits" className="section-title">Giới hạn của mô hình</h2>
        <ul className="list-disc space-y-1 pl-6 text-sm leading-6 text-secondary">
          <li>Dữ liệu nghiên cứu giới hạn ở ảnh lá cà chua và các lớp đã gán nhãn. Ảnh cây khác hoặc ảnh có bối cảnh lạ vẫn có thể tạo khung nhầm.</li>
          <li>Ảnh mờ, thiếu sáng, góc chụp bất lợi và nền phức tạp có thể làm tăng bỏ sót hoặc nhận nhầm.</li>
          <li>{interpretation.confidence}</li>
          <li>{interpretation.healthy} Danh sách rỗng riêng biệt với lớp Healthy.</li>
          <li>{interpretation.box}</li>
          <li>Kết quả mô tả ảnh ở thời điểm chụp, chưa dự báo diễn tiến bệnh. Hãy đối chiếu với các dấu hiệu khác và trao đổi với chuyên gia nông nghiệp khi cần quyết định xử lý.</li>
        </ul>
      </section>
      <section className="panel space-y-3 p-4 sm:p-6" aria-labelledby="parity">
        <h2 id="parity" className="section-title">Đối chiếu ONNX trong tích hợp</h2>
        <p className="text-sm leading-6 text-secondary">Bản .NET và Ultralytics 8.4.202 ghép đúng lớp 160/160 khung trên 39 ảnh. IoU trung bình là 0,99993448. Phép so sánh này đo độ tương đồng giữa hai pipeline trên bộ ảnh đối chiếu kỹ thuật.</p>
        <a className="text-sm font-semibold text-forest underline" href={researchSources.parity}>Xem báo cáo parity và benchmark</a>
      </section>
    </div>
  );
}
