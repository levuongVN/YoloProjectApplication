import { getDiseasePhoto } from "../disease-library/diseasePhotos";
import { samples, type SampleImage } from "./sampleImages";

export function SamplePicker({ selected, disabled, onSelect, simulated }: {
  selected?: string; disabled: boolean; simulated: boolean; onSelect: (sample: SampleImage) => void;
}) {
  const visible = simulated ? samples.filter((sample) => sample.scenario) : samples;
  return (
    <section>
      <h2 className="font-bold">Chọn ảnh mẫu để thử nhanh</h2>
      <p className="mt-1 text-sm text-muted">{simulated ? "Ảnh tham khảo dùng với kịch bản mô phỏng." : "Ảnh tham khảo đã chạy qua ONNX thật. Nhãn mô tả ảnh nguồn và kết quả thực tế được tính khi bạn gửi ảnh."}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {visible.map((sample) => (
          <button type="button" key={sample.id} aria-label={`Chọn mẫu ${sample.title}`} aria-pressed={selected === sample.id}
            disabled={disabled} onClick={() => onSelect(sample)}
            className="interactive-card overflow-hidden rounded-xl border border-line bg-white text-left aria-pressed:border-forest aria-pressed:ring-2 aria-pressed:ring-forest/20 disabled:opacity-65">
            <img src={sample.url} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full border-b border-line bg-paper object-cover" />
            <span className="block px-3 pt-2.5 text-sm font-bold">{sample.title}</span>
            <span className="block px-3 pb-2.5 text-xs text-muted">{sample.subtitle}</span>
          </button>
        ))}
      </div>
      <details className="mt-3 text-xs leading-5 text-muted">
        <summary className="w-fit cursor-pointer rounded-md py-1.5 font-medium text-secondary">Nguồn ảnh mẫu</summary>
        <ul className="mt-1 space-y-1">
          {visible.map((sample) => {
            const photo = sample.source ?? (sample.photoClass ? getDiseasePhoto(sample.photoClass) : undefined);
            return photo && <li key={sample.id}><a href={photo.source} target="_blank" rel="noreferrer" className="text-forest underline">{sample.title} · {photo.author}, {photo.license}</a></li>;
          })}
        </ul>
      </details>
    </section>
  );
}
