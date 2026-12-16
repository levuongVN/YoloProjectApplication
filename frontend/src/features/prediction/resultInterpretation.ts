export const lowConfidenceTitle = "Chưa đủ cơ sở nhận diện";
export const retryPhotoTips = [
  "Dùng ánh sáng tự nhiên và tránh bóng đổ.",
  "Đưa lá vào giữa khung hình và lấy nét vào mặt lá.",
  "Chọn nền đơn giản, tránh để nhiều lá chồng lên nhau.",
];

export function isHealthyClass(className: string) {
  return /^(?:tomato___)?healthy$/i.test(className);
}
