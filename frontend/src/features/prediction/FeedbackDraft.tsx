import { Bookmark, CircleCheck, MessageSquareText, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../components/ui/Button";
import { DiseaseCombobox } from "./DiseaseCombobox";

export function FeedbackDraft({ choice, note, onChoiceChange, onNoteChange, canSave, saving, saved,
  onSave, sending, sent, onSend, suggestedClass, onSuggestedClassChange, message, error, recovery }: {
  choice?: "yes" | "no";
  note: string;
  onChoiceChange: (choice: "yes" | "no") => void;
  onNoteChange: (note: string) => void;
  canSave: boolean; saving: boolean; saved: boolean; onSave: () => void;
  sending: boolean; sent: boolean; onSend: () => void;
  suggestedClass: string; onSuggestedClassChange: (value: string) => void;
  message?: string; error?: string; recovery?: ReactNode;
}) {
  return (
    <section className="panel space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold"><MessageSquareText className="size-4 text-forest" aria-hidden="true" />Kết quả này có chính xác không?</h2>
        <Button type="button" variant="secondary" disabled={!canSave || saved || saving} onClick={onSave}>
          <Bookmark />{saved ? "Đã lưu kết quả" : saving ? "Đang lưu…" : "Lưu kết quả"}
        </Button>
      </div>
      <p className="text-sm leading-6 text-muted">{saved ? "Phản hồi được gắn với kết quả đã lưu này."
        : canSave ? "Ảnh và kết quả chỉ được lưu khi bạn chọn Lưu kết quả. Hãy lưu trước khi gửi phản hồi."
          : "Bạn có thể nhập bản nháp phản hồi trong phiên này."}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Bản nháp phản hồi">
        <Button type="button" variant={choice === "yes" ? "primary" : "secondary"} aria-pressed={choice === "yes"} onClick={() => onChoiceChange("yes")}><ThumbsUp />Đúng</Button>
        <Button type="button" variant={choice === "no" ? "primary" : "secondary"} aria-pressed={choice === "no"} onClick={() => onChoiceChange("no")}><ThumbsDown />Chưa chính xác</Button>
      </div>
      {choice && <label className="block text-sm font-medium text-secondary">Ghi chú phản hồi<textarea rows={2} maxLength={1000} value={note} onChange={(event) => onNoteChange(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-line px-3 py-2" placeholder="Ghi chú thêm về ảnh hoặc tình trạng cây (tùy chọn)" /></label>}
      {saved && choice === "no" && <DiseaseCombobox value={suggestedClass} onChange={onSuggestedClassChange} />}
      {saved && choice && <Button type="button" disabled={sending} onClick={onSend}>
        {sending ? "Đang gửi…" : sent ? "Cập nhật phản hồi" : "Gửi phản hồi"}
      </Button>}
      {message && <p role="status" className="flex gap-2 rounded-lg bg-mist p-3 text-sm text-forest"><CircleCheck className="size-4 shrink-0" aria-hidden="true" />{message}</p>}
      {error && <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
        <p role="alert" className="text-sm text-alert">{error}</p>{recovery}
      </div>}
    </section>
  );
}
