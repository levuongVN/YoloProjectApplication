import { AlertTriangle } from "lucide-react";
import type { ImageQualityIssue } from "./imageQuality";

const messages: Record<ImageQualityIssue, string> = {
  resolution: "Ảnh có độ phân giải thấp. Hãy đưa lá gần hơn và chụp ở kích thước lớn hơn.",
  dark: "Ảnh có thể quá tối. Hãy chụp dưới ánh sáng đều.",
  bright: "Ảnh có thể quá sáng. Hãy tránh nắng gắt và phản chiếu.",
  contrast: "Ảnh có ít chi tiết tương phản. Hãy lấy nét vào bề mặt lá.",
  blur: "Ảnh có thể bị mờ. Hãy giữ chắc tay và lấy nét vào lá.",
};

export function ImageQualityNotice({ issues, beforePrediction = false }: {
  issues: readonly ImageQualityIssue[];
  beforePrediction?: boolean;
}) {
  if (issues.length === 0) return null;
  return (
    <div role="status" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-6 text-amber-950">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">Lưu ý về chất lượng ảnh</p>
        <ul className="list-disc pl-4">{issues.map((issue) => <li key={issue}>{messages[issue]}</li>)}</ul>
        <p>{beforePrediction ? "Bạn có thể đổi ảnh hoặc tiếp tục nhận diện." : "Chất lượng ảnh có thể ảnh hưởng đến các vùng được phát hiện."}</p>
      </div>
    </div>
  );
}
