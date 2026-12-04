import { Check, ChevronDown } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "../../components/ui/Button";
import { useDiseases } from "../../hooks/useDiseases";
import { normalizeSearch } from "../disease-library/catalog";

const unknown = { value: "", label: "Không xác định được bệnh", english: "" };

export function DiseaseCombobox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const catalog = useDiseases();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(-1);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const choices = (catalog.data ?? []).map((row) => ({
    value: row.className, label: row.category === "Khỏe mạnh" ? "Lá khỏe" : row.info.displayNameVi,
    english: row.info.displayNameEn,
  }));
  const selected = value ? choices.find((option) => option.value === value) : unknown;
  const term = normalizeSearch(search);
  const options = [unknown, ...choices].filter((option) =>
    [option.label, option.english].some((text) => normalizeSearch(text).includes(term)));
  const highlighted = active >= 0 && active < options.length ? active : -1;

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    setSearch("");
    setActive(-1);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setSearch("");
      setActive(-1);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (!options.length) return;
      const next = highlighted < 0 ? (event.key === "ArrowDown" ? 0 : options.length - 1)
        : (highlighted + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
      setActive(next);
      requestAnimationFrame(() => document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: "nearest" }));
    } else if (event.key === "Enter" && open && highlighted >= 0) {
      event.preventDefault();
      choose(options[highlighted].value);
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-secondary">Bệnh đề xuất <span className="font-normal">(tùy chọn)</span></label>
      <div className="relative">
        <input ref={input} id={id} role="combobox" type="text" autoComplete="off" aria-autocomplete="list"
          aria-expanded={open} aria-controls={`${id}-options`} aria-activedescendant={open && highlighted >= 0 ? `${id}-option-${highlighted}` : undefined}
          value={open ? search : selected?.label ?? ""} placeholder="Tìm tên tiếng Việt hoặc tiếng Anh"
          className="h-11 w-full rounded-xl border border-line bg-white px-3 pr-12 text-sm"
          onClick={() => setOpen(true)} onChange={(event) => { setSearch(event.target.value); setActive(-1); setOpen(true); }}
          onKeyDown={keyDown} onBlur={() => { setOpen(false); setSearch(""); setActive(-1); }} />
        <Button type="button" variant="ghost" size="icon" tabIndex={-1} aria-label="Mở danh mục bệnh"
          className="absolute inset-y-0 right-0" onPointerDown={(event) => event.preventDefault()}
          onClick={() => { input.current?.focus(); setOpen(!open); }}><ChevronDown /></Button>
        {open && <ul id={`${id}-options`} role="listbox" aria-label="Bệnh trong danh mục" className="panel preview-enter absolute z-20 mt-1 max-h-56 w-full overflow-y-auto p-1 shadow-lg">
          {options.map((option, index) => <li id={`${id}-option-${index}`} key={option.value || "unknown"}
            role="option" aria-selected={option.value === value}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm hover:bg-mist ${highlighted === index ? "bg-mist text-forest" : ""}`}
            onPointerDown={(event) => event.preventDefault()} onClick={() => choose(option.value)}>
            <span>{option.label}{option.english && <small className="block text-xs text-muted">{option.english}</small>}</span>
            {option.value === value && <Check className="size-4 shrink-0 text-forest" aria-hidden="true" />}
          </li>)}
          {!options.length && <li role="presentation" className="p-3 text-sm text-secondary">Không tìm thấy bệnh phù hợp.</li>}
        </ul>}
      </div>
      {catalog.isPending && <p role="status" className="text-xs text-secondary">Đang tải danh mục bệnh…</p>}
      {catalog.isError && <p className="text-xs text-secondary">Danh mục tạm thời chưa tải được. <button type="button" className="text-forest underline" onClick={() => void catalog.refetch()}>Thử lại</button></p>}
      {value && catalog.isSuccess && !selected && <p role="alert" className="text-xs text-alert">Mục đề xuất đã ngừng công khai. Hãy chọn lại.</p>}
    </div>
  );
}
