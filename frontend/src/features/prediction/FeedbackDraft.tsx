import { Bookmark, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "../../components/ui/Button";

export function FeedbackDraft({ choice, note, onChoiceChange, onNoteChange }: {
  choice?: "yes" | "no";
  note: string;
  onChoiceChange: (choice: "yes" | "no") => void;
  onNoteChange: (note: string) => void;
}) {
  return (
    <section className="panel space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold">Kết quả này có chính xác không?</h2>
        <Button type="button" variant="secondary" disabled><Bookmark />Lưu kết quả</Button>
      </div>
      <p className="text-sm leading-6 text-muted">Bạn có thể nhập bản nháp trong phiên này. Gửi phản hồi và lưu kết quả sẽ khả dụng khi hệ thống tài khoản được kết nối.</p>
      <div className="flex gap-2" role="group" aria-label="Bản nháp phản hồi">
        <Button type="button" variant={choice === "yes" ? "primary" : "secondary"} aria-pressed={choice === "yes"} onClick={() => onChoiceChange("yes")}><ThumbsUp />Đúng</Button>
        <Button type="button" variant={choice === "no" ? "primary" : "secondary"} aria-pressed={choice === "no"} onClick={() => onChoiceChange("no")}><ThumbsDown />Chưa chính xác</Button>
      </div>
      {choice && <label className="block text-sm font-medium text-secondary">Ghi chú phản hồi<textarea rows={2} maxLength={1000} value={note} onChange={(event) => onNoteChange(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-line px-3 py-2" placeholder="Ghi chú thêm về ảnh hoặc tình trạng cây (tùy chọn)" /></label>}
    </section>
  );
}
