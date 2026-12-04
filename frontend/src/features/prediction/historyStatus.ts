import type { HistoryItem } from "../../services/accountService";

export function historyStatus(item: Pick<HistoryItem, "status" | "predictedClass" | "diseaseName" | "isLowConfidence" | "taskType" | "diseaseCategory">): {
  title: string; badge: string; tone: "warning" | "green" | "neutral"; guidance?: string;
} {
  if (item.status === "deleting") return { title: "Đang xử lý xóa", badge: "Đang xóa", tone: "warning",
    guidance: "Có thể thử xóa lại nếu ảnh chưa được dọn." };
  if (item.isLowConfidence) return { title: "Chưa đủ cơ sở nhận diện", badge: "Độ tin cậy thấp", tone: "warning",
    guidance: "Hãy chụp lại lá rõ nét, đủ sáng và đặt lá giữa khung hình." };
  if (!item.predictedClass) return { title: item.taskType === "detection" ? "Chưa phát hiện vùng phù hợp" : "Không có kết quả phù hợp",
    badge: "Chưa có kết quả", tone: "neutral" };
  if (/^(tomato___)?healthy$/i.test(item.predictedClass)) return { title: "Lá khỏe", badge: "Mẫu khỏe", tone: "green" };
  return { title: item.diseaseName || item.predictedClass, badge: item.diseaseCategory === "pest" ? "Có dấu hiệu sâu hại" : "Có dấu hiệu bệnh", tone: "warning" };
}
