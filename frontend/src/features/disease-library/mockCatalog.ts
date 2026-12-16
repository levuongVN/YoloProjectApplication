import type { CatalogDisease, DiseaseInfo } from "./catalog";

const umn = "https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management";
const uc = "https://ipm.ucanr.edu/agriculture/tomato";
const leafSpots = "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/yard-and-garden-problems/tomato-leaf-spot-diseases";

export const earlyBlightInfo: DiseaseInfo = {
  displayNameVi: "Bệnh đốm vòng",
  displayNameEn: "Early blight",
  description: "Đốm nâu với các vòng đồng tâm và quầng vàng thường dễ thấy trên lá già gần gốc.",
  symptoms: ["Các đốm sẫm có thể xuất hiện trước trên lá già.", "Vết lớn thường có vòng đồng tâm, với mô lá xung quanh ngả vàng."],
  causes: ["Các loài nấm thuộc chi Alternaria có thể gây bệnh."],
  treatment: ["Đối chiếu triệu chứng trên nhiều lá và tham khảo cán bộ nông nghiệp trước khi xử lý."],
  prevention: ["Giữ tán thông thoáng và ưu tiên tưới ở gốc để lá ít bị ướt."],
  referenceSources: [{ title: "University of Minnesota Extension · Early blight", url: `${umn}/early-blight-in-tomato-and-potato` }],
};

export const lateBlightInfo: DiseaseInfo = {
  displayNameVi: "Bệnh mốc sương",
  displayNameEn: "Late blight",
  description: "Mảng sẫm bất quy tắc trên phiến lá có thể kèm viền trắng ở mặt dưới trong điều kiện ẩm.",
  symptoms: ["Quan sát vết sẫm bất quy tắc từ cả hai mặt lá.", "Có thể có lớp trắng mịn ở rìa vết khi lá ẩm."],
  causes: ["Tác nhân là Phytophthora infestans, một loài nấm giả."],
  treatment: ["Tham khảo cơ quan khuyến nông khi mảng sẫm lan nhanh trên nhiều cây."],
  prevention: ["Dùng cây giống khỏe và theo dõi cây chặt hơn trong các đợt thời tiết mát, ẩm."],
  referenceSources: [{ title: "University of Minnesota Extension · Late blight", url: `${umn}/late-blight` }],
};

export const mockCatalog: CatalogDisease[] = [
  { id: "early-blight", className: "early_blight", modelSupported: true, category: "Nấm", visual: "early-blight", info: earlyBlightInfo, conditions: ["Thời tiết ẩm, sương đọng hoặc lá thường xuyên bị ướt."] },
  { id: "late-blight", className: "late_blight", modelSupported: true, category: "Nấm giả", visual: "late-blight", info: lateBlightInfo, conditions: ["Thời tiết mát và ẩm kéo dài có thể thuận lợi cho bệnh phát triển."] },
  {
    id: "septoria", className: "septoria_leaf_spot", modelSupported: true, category: "Nấm", visual: "septoria",
    info: {
      displayNameVi: "Bệnh đốm lá Septoria", displayNameEn: "Septoria leaf spot",
      description: "Nhiều đốm nhỏ, tâm nhạt và viền sẫm, thường xuất hiện trước ở tầng lá gần đất.",
      symptoms: ["So sánh màu ở tâm và viền vết đốm trên các lá phía dưới."],
      causes: ["Bệnh liên quan đến nấm Septoria lycopersici."],
      treatment: ["Nhờ chuyên gia phân biệt với đốm vòng và đốm vi khuẩn nếu triệu chứng chưa rõ."],
      prevention: ["Tưới vào gốc và hạn chế nước bắn lên lá."],
      referenceSources: [{ title: "University of Minnesota Extension · Tomato leaf spot diseases", url: leafSpots }],
    },
    conditions: ["Lá thường xuyên ẩm là một yếu tố cần ghi nhận khi quan sát."],
  },
  {
    id: "bacterial-spot", className: "bacterial_spot", modelSupported: false, category: "Vi khuẩn", visual: "bacterial-spot",
    info: {
      displayNameVi: "Bệnh đốm vi khuẩn", displayNameEn: "Bacterial spot",
      description: "Các vết nhỏ có thể chuyển từ xanh nhạt sang nâu sẫm hoặc đen.",
      symptoms: ["Quan sát các vết nhỏ sẫm màu và đối chiếu biểu hiện ở quả nếu có."],
      causes: ["Các vi khuẩn thuộc nhóm Xanthomonas có thể gây bệnh."],
      treatment: ["Tham khảo chẩn đoán chuyên môn khi khó phân biệt với các bệnh đốm lá khác."],
      prevention: ["Chọn hạt và cây giống sạch bệnh."],
      referenceSources: [{ title: "UC IPM · Bacterial spot", url: `${uc}/bacterial-spot/` }],
    },
    conditions: ["Vườn ẩm và nước bắn khi mưa là các yếu tố cần theo dõi."],
  },
  {
    id: "yellow-leaf-curl", className: "tomato_yellow_leaf_curl_virus", modelSupported: true, category: "Virus", visual: "yellow-leaf-curl",
    info: {
      displayNameVi: "Bệnh xoăn vàng lá", displayNameEn: "Tomato yellow leaf curl",
      description: "Lá non có thể nhỏ, cong lên và vàng ở mép hoặc giữa các gân.",
      symptoms: ["Quan sát độ cong lên của lá non, vàng mép và sinh trưởng của toàn cây."],
      causes: ["Tomato yellow leaf curl virus (TYLCV) có thể truyền qua bọ phấn trắng."],
      treatment: ["Đề nghị xác nhận chuyên môn khi nghi nhiễm virus."],
      prevention: ["Chọn nguồn cây giống khỏe và giống có khả năng kháng phù hợp địa phương."],
      referenceSources: [{ title: "UC IPM · Tomato yellow leaf curl", url: `${uc}/tomato-yellow-leaf-curl/` }],
    },
    conditions: ["Ghi nhận sự hiện diện của bọ phấn trắng và biểu hiện trên các cây lân cận."],
  },
  {
    id: "healthy", className: "healthy", modelSupported: true, category: "Khỏe mạnh", visual: "healthy",
    info: {
      displayNameVi: "Lá khỏe mạnh", displayNameEn: "Healthy leaf",
      description: "Mẫu đối chiếu phiến lá xanh, gân rõ và chưa thấy vết đốm hoặc biến dạng trong ảnh.",
      symptoms: ["Dùng mẫu để đối chiếu màu lá, gân và mép lá khi quan sát."],
      causes: [], treatment: [], prevention: ["Kiểm tra định kỳ cả hai mặt lá và theo dõi thay đổi trên toàn cây."],
      referenceSources: [{ title: "University of Minnesota Extension · Growing tomatoes", url: "https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-tomatoes" }],
    },
  },
];
