import { AlertTriangle, BookOpen, Clock3, FlaskConical, Leaf, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { LocalImage } from "../components/ui/LocalImage";
import { MockBadge } from "../components/ui/MockBadge";
import { Progress } from "../components/ui/Progress";
import { formatPercent } from "../lib/utils";
import type { PredictionResult, PredictionSession } from "../types/prediction";

function DiseaseDetails({ disease, mock }: {
  disease: NonNullable<PredictionResult["disease"]>;
  mock: boolean;
}) {
  const sections = [
    { title: "Triệu chứng", items: disease.symptoms },
    { title: "Nguyên nhân", items: disease.causes },
    { title: "Hướng xử lý", items: disease.treatment },
    { title: "Phòng ngừa", items: disease.prevention },
  ];

  return (
    <section className="rounded-[2rem] border border-forest/10 bg-mist p-7 md:p-9">
      <h2 className="flex items-center gap-3 font-display text-3xl font-semibold text-forest">
        <BookOpen className="shrink-0 text-leaf" aria-hidden="true" />Thông tin tham khảo
      </h2>
      <p className="mt-4 text-muted">{disease.description}</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {sections.filter(({ items }) => items.length > 0).map(({ title, items }) => (
          <div key={title}>
            <h3 className="font-semibold text-forest">{title}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>
        ))}
      </div>
      {disease.referenceSources.length > 0 && (
        <ul className="mt-5 space-y-1">
          {disease.referenceSources.map((source, index) => (
            <li key={index}><a className="focus-ring text-forest underline" href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>
          ))}
        </ul>
      )}
      {mock && <p className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">Nội dung minh họa giao diện. Hãy tham khảo chuyên gia trước khi xử lý cây.</p>}
    </section>
  );
}

export function ResultPage({ session }: { session: PredictionSession | null }) {
  if (!session) {
    return (
      <section className="shell py-20 text-center">
        <Leaf className="mx-auto size-14 text-leaf" aria-hidden="true" />
        <h1 className="mt-5 font-display text-4xl font-semibold text-forest">Chưa có kết quả nhận diện</h1>
        <p className="mt-4 text-muted">Hãy chọn một ảnh để phân tích. Tải lại trang sẽ kết thúc phiên nhận diện hiện tại.</p>
        <Button asChild className="mt-7"><Link to="/nhan-dien">Quay lại trang nhận diện</Link></Button>
      </section>
    );
  }

  const { file, result } = session;
  const { model, prediction, topPredictions, disease } = result;
  const mock = result.mode === "mock";
  const label = disease?.displayNameVi
    ?? topPredictions.find((item) => item.className === prediction?.className)?.displayName
    ?? prediction?.className;

  return (
    <div className="shell py-12 md:py-16">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="section-kicker">Kết quả nhận diện</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-forest md:text-5xl">Báo cáo chiếc lá</h1>
        </div>
        {mock && <MockBadge />}
      </div>
      <div className="grid gap-6 lg:grid-cols-[.92fr_1.08fr]">
        <section className="min-w-0 overflow-hidden rounded-[2rem] border border-forest/10 bg-white p-3 shadow-[0_20px_60px_rgba(23,77,54,.08)]" aria-label="Ảnh và thông tin model">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.45rem] bg-mist">
            <LocalImage file={file} alt="Lá cà chua được phân tích" />
          </div>
          <div className="grid grid-cols-2 gap-3 p-3 pt-5">
            <div className="rounded-2xl bg-mist p-4">
              <p className="flex items-center gap-2 text-sm text-muted"><Clock3 className="size-4 shrink-0" aria-hidden="true" />{mock ? "Thời gian mẫu" : "Thời gian inference"}</p>
              <p className="mt-2 text-lg font-bold text-forest">{result.inferenceTimeMs} ms</p>
            </div>
            <div className="min-w-0 rounded-2xl bg-mist p-4">
              <p className="flex items-center gap-2 text-sm text-muted"><FlaskConical className="size-4 shrink-0" aria-hidden="true" />Model</p>
              <p className="mt-2 break-words text-sm font-bold text-forest">{model.name} · {model.version}</p>
            </div>
          </div>
        </section>

        <section className="min-w-0 rounded-[2rem] border border-forest/10 bg-white p-6 shadow-[0_20px_60px_rgba(23,77,54,.08)] md:p-9">
          {prediction ? (
            <>
              {prediction.isLowConfidence ? (
                <div className="rounded-2xl bg-amber-50 p-4 text-amber-900">
                  <h2 className="flex items-start gap-2 font-bold"><AlertTriangle className="size-5 shrink-0" aria-hidden="true" />Chưa đủ cơ sở nhận diện</h2>
                  <p className="mt-2 text-sm">Hãy chụp lại một lá rõ nét dưới ánh sáng đều, tránh bóng và nền rối.</p>
                </div>
              ) : (
                <>
                  <h2 className="break-words font-display text-4xl font-semibold text-forest md:text-5xl">{label}</h2>
                  {disease && <p className="mt-2 text-lg italic text-muted">{disease.displayNameEn}</p>}
                </>
              )}
              <div className="mt-8">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                  <span className="text-sm font-semibold text-muted">Độ tin cậy của dự đoán</span>
                  <span className="font-display text-4xl font-bold text-forest">{formatPercent(prediction.confidence)}</span>
                </div>
                <Progress value={prediction.confidence * 100} aria-label="Độ tin cậy của dự đoán" />
              </div>
              {topPredictions.length > 0 && (
                <div className="mt-8 border-t border-forest/10 pt-6">
                  <h3 className="text-sm font-bold text-forest">Các khả năng hàng đầu</h3>
                  <ul className="mt-4 space-y-3">
                    {topPredictions.map((item, index) => (
                      <li key={index} className="flex justify-between gap-3 text-sm">
                        <span className="min-w-0 break-words">{item.displayName ?? item.className}</span>
                        <span className="shrink-0 font-semibold text-forest">{formatPercent(item.confidence)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {result.detections.length > 0 && <p className="mt-4 text-sm text-muted">Số vùng phát hiện: {result.detections.length}</p>}
            </>
          ) : (
            <>
              <h2 className="font-display text-3xl font-semibold text-forest">Không tìm thấy kết quả phù hợp</h2>
              <p className="mt-4 text-muted">Hãy thử một ảnh khác với chiếc lá nằm giữa khung hình.</p>
            </>
          )}
        </section>
      </div>
      <div className="mt-6 grid gap-6">
        {prediction && !prediction.isLowConfidence && disease && <DiseaseDetails disease={disease} mock={mock} />}
        <p className="text-center text-sm text-muted">Lưu kết quả và gửi phản hồi sẽ khả dụng khi hệ thống tài khoản được kết nối.</p>
      </div>
      <div className="mt-6 flex justify-center">
        <Button asChild variant="secondary"><Link to="/nhan-dien"><RefreshCw className="size-4" aria-hidden="true" />Nhận diện ảnh khác</Link></Button>
      </div>
    </div>
  );
}
