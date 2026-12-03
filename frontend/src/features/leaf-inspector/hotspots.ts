import type { LeafState, Vec3 } from "./types";

export type Hotspot = { id: string; title: string; side: "top" | "bottom"; position: Vec3; detail: string };

export const leafStates: Record<LeafState, string> = {
  "early-blight": "Đốm vòng", "late-blight": "Mốc sương", healthy: "Lá khỏe mạnh",
};

export const hotspots: Record<LeafState, Hotspot[]> = {
  "early-blight": [
    { id: "rings", title: "Đốm vòng đồng tâm", side: "top", position: [1.38, 0.22, 0.08], detail: "Các vòng nâu lồng nhau là dấu hiệu có thể quan sát trên vết đốm vòng." },
    { id: "halo", title: "Quầng vàng", side: "top", position: [0.48, 0.19, 0.76], detail: "Mô quanh vết đốm có thể đổi từ xanh sang vàng. Đối chiếu cả hình dạng vết và vị trí trên cây." },
    { id: "early-bottom", title: "Mặt dưới lá", side: "bottom", position: [0.42, 0.02, -0.64], detail: "Lật lá để đối chiếu vị trí và màu vết đốm với mặt trên." },
  ],
  "late-blight": [
    { id: "patch", title: "Mảng sẫm màu", side: "top", position: [1.53, 0.16, 0.06], detail: "Mảng úng sẫm màu có thể có hình dạng bất quy tắc, khác kiểu vòng đồng tâm." },
    { id: "underside", title: "Viền trắng mặt dưới", side: "bottom", position: [0.48, 0.04, -0.66], detail: "Ở điều kiện ẩm, có thể quan sát lớp trắng mịn quanh rìa vết khi lật mặt dưới lá." },
  ],
  healthy: [
    { id: "rib", title: "Gân và cuống lá", side: "top", position: [-0.34, 0.1, 0], detail: "Dùng gân chính và hệ gân phụ làm mốc để quan sát màu sắc trên phiến lá." },
    { id: "healthy-bottom", title: "Gân lá mặt dưới", side: "bottom", position: [0.2, 0.08, -0.05], detail: "Mặt dưới thường nhạt hơn mặt trên và cho thấy cấu trúc gân phụ rõ hơn." },
  ],
};
