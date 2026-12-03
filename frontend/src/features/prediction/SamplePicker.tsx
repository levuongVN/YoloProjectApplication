import { samples, type SampleImage } from "./sampleImages";

export function SamplePicker({ selected, disabled, onSelect }: {
  selected?: string; disabled: boolean; onSelect: (sample: SampleImage) => void;
}) {
  return (
    <section>
      <h2 className="font-bold">Chọn ảnh mẫu để thử nhanh</h2>
      <p className="mt-1 text-sm text-muted">Các hình minh họa dùng để thử luồng nhận diện.</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {samples.map((sample) => (
          <button type="button" key={sample.id} aria-label={`Chọn mẫu ${sample.title}`} aria-pressed={selected === sample.id}
            disabled={disabled} onClick={() => onSelect(sample)}
            className="overflow-hidden rounded-xl border border-line bg-white text-left transition-colors hover:border-green-400 aria-pressed:border-forest aria-pressed:ring-2 aria-pressed:ring-forest/20 disabled:opacity-65">
            <img src={sample.url} alt="" className="aspect-[16/11] w-full border-b border-line bg-paper object-cover" />
            <span className="block px-3 pt-2.5 text-sm font-bold">{sample.title}</span>
            <span className="block px-3 pb-2.5 text-xs text-muted">{sample.subtitle}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
