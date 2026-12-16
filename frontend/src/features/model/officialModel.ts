import type { PredictionResult } from "../../types/prediction";

const orderedClasses = [
  { exportName: "Early Blight", key: "early_blight", label: "Bệnh đốm vòng", category: "fungal" },
  { exportName: "Healthy", key: "healthy", label: "Lá khỏe", category: "healthy" },
  { exportName: "Late Blight", key: "late_blight", label: "Bệnh mốc sương", category: "oomycete" },
  { exportName: "Leaf Miner", key: "leaf_miner", label: "Sâu vẽ bùa", category: "pest" },
  { exportName: "Leaf Mold", key: "leaf_mold", label: "Bệnh mốc lá", category: "fungal" },
  { exportName: "Mosaic Virus", key: "mosaic_virus", label: "Bệnh khảm lá", category: "viral" },
  { exportName: "Septoria", key: "septoria_leaf_spot", label: "Bệnh đốm lá Septoria", category: "fungal" },
  { exportName: "Spider Mites", key: "spider_mites", label: "Nhện đỏ", category: "pest" },
  { exportName: "Yellow Leaf Curl Virus", key: "tomato_yellow_leaf_curl_virus", label: "Bệnh xoăn vàng lá", category: "viral" },
] as const;

export const modelClasses = orderedClasses.map((entry, id) => ({ ...entry, id }));

export const scopeGroups = [
  { label: "lớp bệnh", classes: modelClasses.filter((entry) => entry.category !== "healthy" && entry.category !== "pest") },
  { label: "lớp sinh vật gây hại", classes: modelClasses.filter((entry) => entry.category === "pest") },
  { label: "lớp vùng lá khỏe", classes: modelClasses.filter((entry) => entry.category === "healthy") },
];

export const scopeSummary = `${modelClasses.length} lớp nhận diện, gồm ${new Intl.ListFormat("vi", { type: "conjunction" }).format(scopeGroups.map(({ label, classes }) => `${classes.length} ${label}`))}`;

export const officialModel = {
  name: "YOLO26-M",
  version: "fp32-500087cc5768",
  taskType: "detection",
  inputSide: 640,
  confidence: 0.5,
  nmsIou: 0.5,
  artifactBytes: 81_680_450,
  sha256: "500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248",
} as const;

export const researchSplits = [
  { name: "Huấn luyện", count: 3431 },
  { name: "Validation", count: 404 },
  { name: "Test", count: 404 },
];
export const testMetrics = [
  { name: "Precision", value: 0.9382, description: "Tỷ lệ phát hiện đúng trong các phát hiện được báo cáo theo giao thức đánh giá." },
  { name: "Recall", value: 0.8922, description: "Tỷ lệ vùng đã gán nhãn mà mô hình tìm được theo giao thức đánh giá." },
  { name: "mAP@50", value: 0.9620, description: "Trung bình AP qua các lớp ở ngưỡng chồng lấp IoU 0,50." },
  { name: "mAP@50:95", value: 0.8813, description: "Trung bình AP qua các lớp và các ngưỡng IoU từ 0,50 đến 0,95." },
];

export const researchSources = {
  modelCard: "https://github.com/levuongVN/YoloProjectApplication/blob/944255ae306f929276b7a502c26649bdd66580f1/docs/MODEL_CARD.md",
  parity: "https://github.com/levuongVN/YoloProjectApplication/blob/944255ae306f929276b7a502c26649bdd66580f1/docs/MODEL_PARITY_REPORT.md",
};

export const interpretation = {
  confidence: "Confidence là điểm của dự đoán. Điểm này không bảo đảm chẩn đoán đúng và không đo hiệu năng chung của mô hình.",
  healthy: "Vùng phát hiện có đặc điểm giống lớp Healthy. Kết quả này không khẳng định toàn bộ lá hoặc cây khỏe.",
  empty: "Ảnh có thể thiếu nét, triệu chứng chưa điển hình, khác dữ liệu huấn luyện hoặc thuộc tình trạng ngoài các lớp hỗ trợ. Danh sách rỗng cho biết không có vùng nào đạt điều kiện phát hiện.",
  box: "Khung đánh dấu vị trí mô hình phát hiện. Khung không đo chính xác diện tích mô lá bị bệnh.",
};

export function isOfficialModel(result: Pick<PredictionResult, "model" | "mode">) {
  return result.mode === "model" && result.model.taskType === officialModel.taskType &&
    result.model.name === officialModel.name && result.model.version === officialModel.version;
}

const researchPercent = new Intl.NumberFormat("vi-VN", {
  style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2,
});
export const formatResearchPercent = (value: number) => researchPercent.format(value);
