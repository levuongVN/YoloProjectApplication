import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Leaf,
  Upload,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Info,
  Search,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Trash2,
  Bookmark,
  ThumbsUp,
  ThumbsDown,
  X,
  Menu,
  ShieldAlert,
  Cpu,
  Layers,
  Server,
  Clock,
  Sliders,
  BookOpen,
  FileImage,
  Check,
  ExternalLink,
  ScanLine,
  HelpCircle,
  Stethoscope,
  RotateCcw,
  FlipVertical2,
  Box,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Eye
} from 'lucide-react';

// ============================================================================
// MOCK DATABASE: KIẾN THỨC BỆNH LÁ CÀ CHUA (Nguồn dữ liệu tham khảo)
// ============================================================================
const DISEASE_DATABASE = [
  {
    id: 'early-blight',
    className: 'Tomato___Early_blight',
    nameVi: 'Bệnh đốm vòng (Đốm sớm)',
    nameEn: 'Early Blight',
    category: 'Nấm',
    severity: 'Trung bình',
    severityLevel: 'medium',
    shortDesc:
      'Gây ra các đốm tròn màu nâu có vòng đồng tâm đặc trưng như bia bắn, xung quanh có quầng vàng, thường khởi phát từ lá già phía dưới.',
    description:
      'Bệnh đốm vòng (Early Blight) do nấm Alternaria solani gây ra, rất phổ biến ở các vùng trồng cà chua. Bệnh làm giảm diện tích quang hợp, khiến cây suy yếu, lá rụng sớm và giảm năng suất quả.',
    symptoms: [
      'Vết bệnh xuất hiện đầu tiên ở các lá già gần gốc, dạng đốm nhỏ màu nâu sẫm.',
      'Khi phát triển, vết bệnh có hình tròn hoặc góc cạnh với các vòng tròn đồng tâm rõ rệt (dạng mắt cua / bia bắn).',
      'Xung quanh vết bệnh thường có quầng màu vàng nhạt do diệp lục bị phân hủy.',
      'Bệnh nặng làm mép lá cháy khô, lá vàng úa toàn bộ và rụng sớm, để lộ quả dễ bị cháy nắng.'
    ],
    causes: [
      'Tác nhân gây bệnh: Nấm Alternaria solani.',
      'Nguồn bệnh tồn tại trên tàn dư cây trồng, đất canh tác và hạt giống nhiễm nấm.'
    ],
    conditions: [
      'Nhiệt độ ấm từ 24–29°C kết hợp với sương đêm, mưa rào hoặc tưới phun đọng nước trên lá.',
      'Cây thiếu dinh dưỡng (đặc biệt là đạm và kali) hoặc đang nuôi nhiều quả dễ nhiễm bệnh hơn.'
    ],
    treatment: [
      'Tỉa bỏ các lá già bị bệnh ở tầng dưới để hạn chế bào tử bắn lên tầng lá trên.',
      'Bổ sung phân bón cân đối giúp cây phục hồi sức sinh trưởng.',
      'Tham khảo sử dụng các hoạt chất trừ nấm phổ rộng (Chlorothalonil, Azoxystrobin hoặc gốc đồng) theo đúng hướng dẫn kỹ thuật địa phương.'
    ],
    prevention: [
      'Phủ màng phủ nông nghiệp hoặc rơm rạ quanh gốc để ngăn đất chứa bào tử bắn lên lá khi mưa.',
      'Tưới nước vào gốc vào buổi sáng, giữ tán lá khô ráo vào ban đêm.',
      'Xử lý hạt giống sạch bệnh và luân canh với cây khác họ Cà ít nhất 2 năm.'
    ],
    references: [
      'University of Minnesota Extension — Early Blight of Tomato',
      'PlantVillage Dataset Documentation — Alternaria solani',
      'Viện Bảo vệ Thực vật Việt Nam — Quy trình quản lý bệnh hại cà chua'
    ],
    visualType: 'early-blight'
  },
  {
    id: 'late-blight',
    className: 'Tomato___Late_blight',
    nameVi: 'Bệnh mốc sương',
    nameEn: 'Late Blight',
    category: 'Nấm',
    severity: 'Cao',
    severityLevel: 'high',
    shortDesc:
      'Bệnh nguy hiểm do nấm giả Phytophthora infestans gây ra, tạo mảng nâu đen úng nước và lớp mốc trắng ở mặt dưới lá, lây lan rất nhanh.',
    description:
      'Bệnh mốc sương (Late Blight) là một trong những bệnh hại nghiêm trọng nhất trên cây cà chua. Tác nhân gây bệnh tấn công lá, thân và quả, có thể làm tàn lụi toàn bộ ruộng cà chua chỉ trong vài ngày nếu không phát hiện sớm.',
    symptoms: [
      'Xuất hiện các mảng màu xanh xám hoặc xanh đậm, dạng úng nước ở mép lá hoặc chóp lá.',
      'Vết bệnh nhanh chóng lan rộng, chuyển sang màu nâu sẫm đến đen, ranh giới không rõ ràng.',
      'Trong điều kiện ẩm độ cao (sáng sớm hoặc sau mưa), mặt dưới lá xuất hiện lớp mốc trắng mịn quanh rìa vết bệnh.',
      'Lá bị bệnh nặng sẽ khô héo, xoăn lại và thối nhũn có mùi đặc trưng.'
    ],
    causes: [
      'Tác nhân gây bệnh: Nấm giả Phytophthora infestans (nhóm Oomycete).',
      'Bào tử phát tán rất nhanh qua gió, nước mưa, dụng cụ canh tác và ruộng khoai tây lân cận.'
    ],
    conditions: [
      'Nhiệt độ mát từ 15–22°C, độ ẩm không khí trên 85%, có sương mù hoặc mưa phùn kéo dài.',
      'Mật độ trồng quá dày, tán lá rậm rạp kém thông thoáng.'
    ],
    treatment: [
      'Ngắt bỏ và tiêu hủy ngay các lá, cành hoặc cây bị nhiễm nặng để cắt nguồn bào tử.',
      'Ngưng tưới phun mưa lên tán lá; chuyển sang tưới rãnh hoặc tưới nhỏ giọt vào gốc.',
      'Tham khảo sử dụng các hoạt chất đặc trị nấm giả được phép lưu hành (nhóm gốc đồng, Mancozeb, Metalaxyl) theo khuyến cáo của cán bộ nông nghiệp.'
    ],
    prevention: [
      'Sử dụng giống cà chua có khả năng chống chịu hoặc kháng bệnh mốc sương.',
      'Luân canh với các cây trồng khác họ Cà (lúa, ngô, đậu) từ 2–3 vụ.',
      'Vệ sinh đồng ruộng sạch sẽ sau thu hoạch, không trồng gần ruộng khoai tây đang có bệnh.'
    ],
    references: [
      'Cornell University — Vegetable MD Online: Late Blight of Tomato',
      'FAO — Integrated Pest Management for Tomato'
    ],
    visualType: 'late-blight'
  },
  {
    id: 'septoria-leaf-spot',
    className: 'Tomato___Septoria_leaf_spot',
    nameVi: 'Bệnh đốm lá Septoria',
    nameEn: 'Septoria Leaf Spot',
    category: 'Nấm',
    severity: 'Trung bình',
    severityLevel: 'medium',
    shortDesc:
      'Tạo hàng loạt đốm nhỏ hình tròn, viền nâu đậm, tâm màu xám trắng với các chấm đen li ti ở giữa, gây rụng lá hàng loạt từ dưới lên.',
    description:
      'Bệnh đốm lá Septoria do nấm Septoria lycopersici gây ra. Bệnh chủ yếu tấn công phiến lá, ít khi gây hại trực tiếp lên quả nhưng làm rụng lá mạnh khi gặp thời tiết ẩm ướt kéo dài.',
    symptoms: [
      'Xuất hiện nhiều đốm tròn nhỏ (đường kính 2–5 mm) rải rác trên các lá già gần mặt đất.',
      'Vết bệnh có viền ngoài màu nâu sẫm hoặc đen, phần tâm màu xám nhạt đến trắng.',
      'Quan sát kỹ tâm vết bệnh thấy các chấm đen li ti (ổ bào tử nấm).',
      'Các đốm bệnh liên kết lại làm lá chuyển vàng, khô cháy và rụng dần từ tầng dưới lên.'
    ],
    causes: [
      'Tác nhân gây bệnh: Nấm Septoria lycopersici.',
      'Bào tử tồn tại lâu trên tàn dư cây cà chua cũ, cọc giàn và cỏ dại họ Cà.'
    ],
    conditions: [
      'Thời tiết ấm ẩm (20–25°C), mưa nhiều hoặc tưới phun thường xuyên làm bào tử bắn lên lá.'
    ],
    treatment: [
      'Loại bỏ các lá nhiễm bệnh ngay khi phát hiện và không ủ làm phân xanh tại vườn.',
      'Tránh chạm vào cây hoặc tỉa nhánh khi tán lá còn ướt để hạn chế lây lan cơ học.',
      'Phun phòng trừ nấm phổ rộng theo hướng dẫn kỹ thuật khi bệnh có xu hướng lan lên tầng lá giữa.'
    ],
    prevention: [
      'Trồng với mật độ hợp lý, làm giàn cao để tán lá thông thoáng.',
      'Dọn sạch cỏ dại thuộc họ Cà xung quanh ruộng trồng.',
      'Khử trùng cọc giàn và dụng cụ làm vườn trước mỗi vụ mới.'
    ],
    references: [
      'Missouri Botanical Garden — Septoria Leaf Spot',
      'UC IPM — Tomato Pest Management Guidelines'
    ],
    visualType: 'septoria'
  },
  {
    id: 'bacterial-spot',
    className: 'Tomato___Bacterial_spot',
    nameVi: 'Bệnh đốm vi khuẩn',
    nameEn: 'Bacterial Spot',
    category: 'Vi khuẩn',
    severity: 'Cao',
    severityLevel: 'high',
    shortDesc:
      'Do vi khuẩn Xanthomonas gây ra, tạo các chấm đen nhỏ úng nước, dễ rách thủng lá và lây lan mạnh khi có mưa gió.',
    description:
      'Bệnh đốm vi khuẩn (Bacterial Spot) do nhóm vi khuẩn Xanthomonas spp. gây ra. Bệnh gây hại trên lá, thân và cả quả, làm giảm mạnh chất lượng và giá trị thương phẩm của cà chua.',
    symptoms: [
      'Xuất hiện các đốm nhỏ màu nâu đen đến đen, hình tròn hoặc góc cạnh, hơi úng nước.',
      'Vết bệnh thường tập trung dày đặc ở mép lá và chóp lá, đôi khi có viền vàng mỏng.',
      'Khi thời tiết khô, tâm vết bệnh khô giòn và rách tạo lỗ thủng nhỏ trên phiến lá.'
    ],
    causes: [
      'Tác nhân gây bệnh: Vi khuẩn Xanthomonas perforans, X. euvesicatoria và các loài liên quan.',
      'Vi khuẩn có thể lây truyền qua hạt giống nhiễm bệnh và cây con ngay từ vườn ươm.'
    ],
    conditions: [
      'Thời tiết nóng ẩm (25–30°C), mưa to kèm gió mạnh tạo vết thương cơ học trên lá.'
    ],
    treatment: [
      'Không sử dụng thuốc trừ nấm đơn thuần vì không có tác dụng diệt vi khuẩn.',
      'Loại bỏ cây bị nặng ở giai đoạn sớm; hạn chế chăm sóc khi vườn đang ướt.',
      'Tham khảo sử dụng các chế phẩm gốc đồng kết hợp quản lý canh tác theo hướng dẫn chuyên môn.'
    ],
    prevention: [
      'Sử dụng hạt giống sạch bệnh có chứng nhận hoặc xử lý hạt bằng nước ấm đúng kỹ thuật.',
      'Kiểm tra kỹ cây giống trước khi đưa ra trồng đại trà.',
      'Luân canh cây trồng và vệ sinh sạch tàn dư thực vật sau thu hoạch.'
    ],
    references: [
      'University of Florida IFAS — Bacterial Spot of Tomato',
      'AVRDC (World Vegetable Center) — Tomato Disease Guide'
    ],
    visualType: 'bacterial-spot'
  },
  {
    id: 'yellow-leaf-curl',
    className: 'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
    nameVi: 'Bệnh xoăn vàng lá (TYLCV)',
    nameEn: 'Tomato Yellow Leaf Curl Virus',
    category: 'Virus',
    severity: 'Cao',
    severityLevel: 'high',
    shortDesc:
      'Do virus TYLCV truyền qua bọ phấn trắng; lá non nhỏ lại, mép lá vàng và cong cúp lên trên, cây còi cọc chậm lớn.',
    description:
      'Bệnh xoăn vàng lá cà chua (TYLCV) là bệnh virus nguy hiểm do bọ phấn trắng (Bemisia tabaci) làm môi giới truyền bệnh. Cây nhiễm sớm thường bị lùn, hoa rụng nhiều và gần như mất trắng năng suất.',
    symptoms: [
      'Lá ngọn và lá non thu nhỏ kích thước, mép lá chuyển vàng rõ rệt và cong cúp lên trên dạng thìa.',
      'Phiến lá nhăn nheo, dày và giòn hơn so với lá bình thường.',
      'Cây sinh trưởng chậm, đốt thân ngắn, tán cây bụi rậm và còi cọc.'
    ],
    causes: [
      'Tác nhân gây bệnh: Begomovirus (Tomato Yellow Leaf Curl Virus).',
      'Môi giới truyền bệnh: Bọ phấn trắng chích hút nhựa từ cây bệnh sang cây khỏe.'
    ],
    conditions: [
      'Thời tiết nóng khô, mật độ bọ phấn trắng cao trong vườn ươm hoặc ruộng trồng.'
    ],
    treatment: [
      'Không có thuốc đặc trị virus; cần nhổ bỏ và tiêu hủy sớm các cây biểu hiện nặng để cắt nguồn lây.',
      'Kiểm soát chặt mật độ bọ phấn trắng bằng bẫy dính vàng và biện pháp quản lý dịch hại tổng hợp (IPM).'
    ],
    prevention: [
      'Trồng các giống cà chua lai có gen kháng virus TYLCV.',
      'Che chắn vườn ươm bằng lưới chống côn trùng mịn và vệ sinh cỏ dại ký chủ quanh ruộng.'
    ],
    references: [
      'UC IPM — Tomato Yellow Leaf Curl Management',
      'AVRDC — Managing Tomato Yellow Leaf Curl Disease'
    ],
    visualType: 'yellow-leaf-curl'
  },
  {
    id: 'healthy',
    className: 'Tomato___healthy',
    nameVi: 'Lá khỏe mạnh',
    nameEn: 'Healthy Leaf',
    category: 'Khỏe mạnh',
    severity: 'An toàn',
    severityLevel: 'safe',
    shortDesc:
      'Phiến lá xanh đồng đều, gân lá rõ nét, không xuất hiện đốm hoại tử, lớp mốc hay dấu hiệu biến dạng bất thường.',
    description:
      'Mẫu lá cà chua ở trạng thái sinh trưởng bình thường, không ghi nhận các đặc trưng thị giác của nhóm bệnh nấm, vi khuẩn hay virus phổ biến.',
    symptoms: [
      'Màu xanh lục tự nhiên, phân bố sắc tố diệp lục đồng đều trên toàn bộ phiến lá.',
      'Bề mặt lá căng, không có vết úng nước, đốm nâu, quầng vàng hay lớp phấn mốc.',
      'Mép lá răng cưa nguyên vẹn, không bị cháy khô hoặc xoăn bất thường.'
    ],
    causes: [
      'Cây được cung cấp đầy đủ ánh sáng, nước tưới và dinh dưỡng cân đối.'
    ],
    conditions: [
      'Môi trường canh tác thông thoáng, mật độ hợp lý và ít áp lực từ nguồn sâu bệnh.'
    ],
    treatment: [
      'Không cần sử dụng thuốc bảo vệ thực vật.',
      'Tiếp tục duy trì chế độ tưới tiêu và bón phân cân đối theo từng giai đoạn sinh trưởng.'
    ],
    prevention: [
      'Thăm vườn định kỳ 2–3 ngày/lần, đặc biệt quan sát mặt dưới các lá già gần gốc.',
      'Giữ vệ sinh luống trồng, tỉa lá già hợp lý để duy trì độ thông thoáng.'
    ],
    references: [
      'Tài liệu kỹ thuật canh tác cà chua theo tiêu chuẩn VietGAP'
    ],
    visualType: 'healthy'
  }
];

// ============================================================================
// CUSTOM SVG BOTANICAL LEAF ILLUSTRATIONS (Không dùng emoji)
// ============================================================================
const LeafIllustration = ({ type = 'healthy', className = 'w-full h-full' }) => {
  const isBlurry = type === 'blurry';

  return (
    <svg
      viewBox="0 0 320 220"
      className={className}
      role="img"
      aria-label={`Minh họa lá cà chua - ${type}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter id="softBlurLeaf" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4.5" />
        </filter>
        <pattern id="subtleBotanicalGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
        </pattern>
      </defs>

      <rect width="320" height="220" fill={isBlurry ? '#e2e8f0' : '#f4f7f4'} />
      <rect width="320" height="220" fill="url(#subtleBotanicalGrid)" opacity="0.55" />

      <g filter={isBlurry ? 'url(#softBlurLeaf)' : undefined} opacity={isBlurry ? 0.78 : 1}>
        {/* Cuống lá */}
        <path
          d="M 48 168 Q 88 148 112 135"
          fill="none"
          stroke="#166534"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Phiến lá cà chua dạng răng cưa */}
        <path
          d="M 108 137
             C 112 102, 134 72, 165 56
             C 180 49, 198 52, 210 42
             C 226 52, 245 48, 266 44
             C 262 66, 258 84, 244 98
             C 254 110, 248 128, 232 138
             C 234 156, 214 170, 192 172
             C 172 184, 144 178, 126 164
             C 114 156, 108 148, 108 137 Z"
          fill={type === 'yellow-leaf-curl' ? '#65a30d' : '#15803d'}
          stroke={type === 'yellow-leaf-curl' ? '#ca8a04' : '#14532d'}
          strokeWidth={type === 'yellow-leaf-curl' ? '4.5' : '2.5'}
          strokeLinejoin="round"
        />

        {/* Gân lá */}
        <path
          d="M 110 137 Q 180 96 258 50"
          fill="none"
          stroke="#86efac"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M 142 119 Q 152 88 172 68 M 168 103 Q 186 78 212 62 M 196 86 Q 216 74 238 66"
          fill="none"
          stroke="#86efac"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d="M 146 118 Q 168 136 184 156 M 176 100 Q 198 118 214 134 M 204 84 Q 222 96 234 108"
          fill="none"
          stroke="#86efac"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.55"
        />

        {type === 'late-blight' && (
          <g>
            <path
              d="M 178 102 C 194 92, 224 98, 236 118 C 242 134, 226 160, 202 164 C 180 166, 168 146, 170 124 Z"
              fill="#451a03"
              opacity="0.88"
            />
            <path
              d="M 176 105 C 192 98, 218 102, 228 118"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="3"
              strokeDasharray="3 3"
              opacity="0.85"
            />
            <ellipse cx="148" cy="144" rx="18" ry="13" fill="#572408" opacity="0.82" />
            <ellipse cx="148" cy="144" rx="21" ry="16" fill="none" stroke="#a3e635" strokeWidth="2" opacity="0.45" />
          </g>
        )}

        {type === 'early-blight' && (
          <g>
            <g transform="translate(174, 118)">
              <circle r="19" fill="#facc15" opacity="0.45" />
              <circle r="14" fill="#78350f" />
              <circle r="9.5" fill="none" stroke="#b45309" strokeWidth="1.8" />
              <circle r="5" fill="none" stroke="#d97706" strokeWidth="1.5" />
            </g>
            <g transform="translate(216, 86)">
              <circle r="14" fill="#facc15" opacity="0.45" />
              <circle r="10" fill="#78350f" />
              <circle r="6" fill="none" stroke="#b45309" strokeWidth="1.5" />
            </g>
            <g transform="translate(148, 142)">
              <circle r="11" fill="#facc15" opacity="0.4" />
              <circle r="7.5" fill="#78350f" />
              <circle r="4" fill="none" stroke="#b45309" strokeWidth="1.2" />
            </g>
          </g>
        )}

        {type === 'septoria' && (
          <g>
            {[
              [152, 108, 6],
              [172, 92, 5.5],
              [188, 124, 6.5],
              [162, 138, 5.5],
              [206, 104, 6],
              [224, 82, 5],
              [212, 138, 5.5],
              [182, 152, 5],
              [140, 128, 4.5]
            ].map(([cx, cy, r], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r={r} fill="#713f12" />
                <circle cx={cx} cy={cy} r={r * 0.55} fill="#e2e8f0" />
                <circle cx={cx} cy={cy} r={1.1} fill="#1e293b" />
              </g>
            ))}
          </g>
        )}

        {type === 'yellow-leaf-curl' && (
          <g>
            <ellipse cx="164" cy="108" rx="18" ry="11" fill="#fde047" opacity="0.6" />
            <ellipse cx="206" cy="94" rx="20" ry="12" fill="#fef08a" opacity="0.58" />
            <ellipse cx="192" cy="142" rx="16" ry="10" fill="#fde047" opacity="0.55" />
          </g>
        )}

        {type === 'bacterial-spot' && (
          <g>
            {[
              [232, 66, 3.2],
              [244, 78, 3.8],
              [226, 94, 3.5],
              [236, 114, 4],
              [218, 128, 3.2],
              [200, 150, 3.8],
              [184, 158, 3],
              [158, 92, 3.2],
              [168, 76, 3.5],
              [194, 70, 3]
            ].map(([cx, cy, r], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r={r + 2} fill="#facc15" opacity="0.35" />
                <circle cx={cx} cy={cy} r={r} fill="#1c1917" />
              </g>
            ))}
          </g>
        )}

        {type === 'blurry' && (
          <g>
            <ellipse cx="185" cy="118" rx="26" ry="18" fill="#78350f" opacity="0.45" />
          </g>
        )}
      </g>

      {isBlurry && (
        <g transform="translate(16, 182)">
          <rect width="142" height="24" rx="6" fill="#0f172a" opacity="0.72" />
          <text x="10" y="16" fill="#f8fafc" fontSize="11" fontFamily="Be Vietnam Pro, sans-serif">
            Ảnh thiếu nét / Mờ
          </text>
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// PURE SYNCHRONOUS 3D ENGINE FOR TOMATO LEAF INSPECTOR (ZERO CDN / INSTANT START)
// ============================================================================
const LEAF_3D_HOTSPOTS = [
  {
    id: 'concentric-rings',
    label: 'Đốm vòng đồng tâm',
    shortTag: 'Đốm vòng đồng tâm',
    side: 'top',
    position: [1.38, 0.22, 0.08],
    cameraOffset: { theta: 0.42, phi: 0.65, radius: 2.45 },
    details: {
      'early-blight': {
        symptom:
          'Vết hoại tử màu nâu sẫm có các vòng tròn đồng tâm xếp lớp như bia bắn, đường kính 5–12 mm trên mặt trên lá.',
        cause:
          'Nấm Alternaria solani xâm nhập qua biểu bì và mở rộng vết bệnh theo chu kỳ ẩm độ ngày đêm.',
        aiCue:
          'Mô hình AI tập trung vào cấu trúc vòng đồng tâm tương phản cao và biên dạng nâu đậm đặc trưng.'
      },
      'late-blight': {
        symptom:
          'Mảng úng nước màu xanh xám chuyển nhanh sang nâu đen, lan rộng không đều và không có vòng đồng tâm.',
        cause:
          'Nấm giả Phytophthora infestans phá hủy tế bào lá rất nhanh trong điều kiện ẩm mát.',
        aiCue:
          'AI trích xuất vùng mất màu tối diện rộng, ranh giới mờ và độ bão hòa sắc xanh giảm mạnh.'
      },
      healthy: {
        symptom:
          'Bề mặt biểu bì lá xanh lục đồng đều, căng mịn, không xuất hiện vết hoại tử hay đốm nâu.',
        cause: 'Mô lá quang hợp bình thường, chưa chịu tác động của tác nhân nấm bệnh.',
        aiCue: 'Phân bố sắc tố xanh (Chlorophyll) đồng nhất, không có cụm pixel dị thường.'
      }
    }
  },
  {
    id: 'yellow-halo',
    label: 'Quầng vàng quanh vết bệnh',
    shortTag: 'Quầng vàng',
    side: 'top',
    position: [0.36, 0.16, 0.88],
    cameraOffset: { theta: 0.92, phi: 0.7, radius: 2.55 },
    details: {
      'early-blight': {
        symptom:
          'Vòng mô màu vàng nhạt (chlorosis) bao quanh đốm nâu do diệp lục bị phân hủy trước khi mô hoại tử hẳn.',
        cause:
          'Độc tố từ sợi nấm Alternaria lan ra vùng tế bào lân cận làm suy giảm nhanh sắc tố xanh.',
        aiCue:
          'Dải chuyển màu vàng–nâu bao quanh tâm hoại tử giúp AI phân biệt rõ với vết cháy nắng cơ học.'
      },
      'late-blight': {
        symptom:
          'Viền xanh nhạt hơi úng nước bao quanh mảng nâu đen, dễ quan sát dưới ánh sáng tự nhiên.',
        cause:
          'Sợi nấm giả đang tiếp tục xâm lấn sang các tế bào mô giậu khỏe mạnh xung quanh.',
        aiCue:
          'Vùng chuyển tiếp màu xanh xám–nâu có kết cấu mờ là đặc trưng quan trọng của bệnh mốc sương.'
      },
      healthy: {
        symptom:
          'Không có hiện tượng vàng lá cục bộ; sắc xanh chuyển tiếp tự nhiên từ gân chính ra mép lá.',
        cause: 'Cây được cung cấp đủ dinh dưỡng đạm, magie và ánh sáng đồng đều.',
        aiCue: 'Độ lệch sắc độ giữa các vùng trên phiến lá nằm trong ngưỡng an toàn.'
      }
    }
  },
  {
    id: 'midrib-petiole',
    label: 'Gân lá & cuống lá',
    shortTag: 'Gân & cuống lá',
    side: 'top',
    position: [-0.42, 0.1, 0.0],
    cameraOffset: { theta: -0.58, phi: 0.72, radius: 2.65 },
    details: {
      'early-blight': {
        symptom:
          'Gân chính vẫn giữ độ cứng ở giai đoạn đầu, nhưng có thể xuất hiện vết nâu kéo dài khi bệnh nặng.',
        cause: 'Bào tử nấm bám dọc theo rãnh gân lá khi nước mưa hoặc sương đêm đọng lại.',
        aiCue: 'AI dùng trục gân chính làm mốc hình học để định vị phiến lá và tách nền đất.'
      },
      'late-blight': {
        symptom:
          'Cuống lá và gân chính dễ bị thâm đen, mềm nhũn làm cả chùm lá chét rũ xuống nhanh chóng.',
        cause: 'Phytophthora infestans tấn công trực tiếp hệ mạch dẫn chạy dọc cuống lá.',
        aiCue: 'Vệt thâm tối chạy dọc trục cuống lá là tín hiệu cảnh báo mức độ nhiễm bệnh nghiêm trọng.'
      },
      healthy: {
        symptom:
          'Cuống lá và hệ gân chính nổi rõ, màu xanh sáng, đàn hồi tốt và không bị thâm nhũn.',
        cause: 'Hệ mạch dẫn vận chuyển nước và chất dinh dưỡng thông suốt.',
        aiCue: 'Cấu trúc gân đối xứng rõ nét giúp xác nhận ảnh đầu vào đủ độ sắc nét để phân tích.'
      }
    }
  },
  {
    id: 'necrotic-margin',
    label: 'Mép lá cháy khô',
    shortTag: 'Mép lá cháy khô',
    side: 'top',
    position: [1.82, 0.08, -0.26],
    cameraOffset: { theta: -0.4, phi: 0.66, radius: 2.4 },
    details: {
      'early-blight': {
        symptom:
          'Mép răng cưa khô giòn, hơi cong lên và chuyển màu nâu vàng khi nhiều đốm bệnh hội tụ.',
        cause: 'Mất nước cục bộ ở vùng mép lá do hệ mô dẫn phía trong bị tổn thương.',
        aiCue: 'Đường biên răng cưa đổi màu nâu khô kết hợp biến dạng nhẹ tại viền lá.'
      },
      'late-blight': {
        symptom:
          'Chóp và mép lá là vị trí khởi phát phổ biến nhất do giọt sương đọng lại, cháy đen và rủ mềm.',
        cause: 'Bào tử động (zoospore) cần màng nước mỏng ở mép lá để nảy mầm xâm nhập mô.',
        aiCue: 'Vùng tối lan từ mép ngoài vào trong là dấu hiệu điển hình để phân loại mốc sương.'
      },
      healthy: {
        symptom:
          'Răng cưa mép lá sắc nét, nguyên vẹn, không có vết cháy khô hay xoăn bất thường.',
        cause: 'Độ ẩm không khí và chế độ tưới tiêu ổn định.',
        aiCue: 'Đường biên phiến lá liên tục, sắc xanh đồng đều ra tới tận chóp răng cưa.'
      }
    }
  },
  {
    id: 'underside-spores',
    label: 'Mặt dưới lá - Bào tử nấm',
    shortTag: 'Mặt dưới lá',
    side: 'bottom',
    position: [0.32, -0.14, -0.82],
    cameraOffset: { theta: -0.85, phi: 2.38, radius: 2.5 },
    details: {
      'early-blight': {
        symptom:
          'Mặt dưới lá xanh nhạt hơn mặt trên, vết đốm nâu hằn xuyên qua phiến lá nhưng không có lớp mốc trắng.',
        cause: 'Mô lá bị hoại tử xuyên lớp từ mặt trên xuống biểu bì mặt dưới.',
        aiCue: 'Quan sát mặt dưới giúp loại trừ bệnh mốc sương (vốn có viền mốc trắng đặc trưng).'
      },
      'late-blight': {
        symptom:
          'Xuất hiện lớp mốc trắng mịn như phấn bao quanh rìa vết bệnh vào sáng sớm hoặc khi độ ẩm trên 85%.',
        cause:
          'Cành mang bào tử của Phytophthora infestans mọc qua lỗ khí khổng ở mặt dưới lá.',
        aiCue:
          'Vành bào tử trắng mịn trên nền tối ở mặt dưới là dấu hiệu chẩn đoán đặc hiệu nhất của mốc sương.'
      },
      healthy: {
        symptom:
          'Mặt dưới lá màu xanh nhạt tự nhiên, gân phụ nổi rõ, sạch sẽ, không có lớp phấn mốc hay côn trùng.',
        cause: 'Tán lá thông thoáng, không có sự phát triển của bào tử nấm hại.',
        aiCue: 'Bề mặt mịn đồng nhất, không có mảng trắng hoặc chấm đen dị thường.'
      }
    }
  }
];

// 3D Vector Math Helpers
const vecSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vecCross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
const vecDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vecNorm = (v) => {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
};
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerpRGB = (c1, c2, t) => [
  lerp(c1[0], c2[0], t),
  lerp(c1[1], c2[1], t),
  lerp(c1[2], c2[2], t)
];

// Rotate & translate a local 3D point into world space (Euler XYZ)
const transformPoint = (p, pos, rot) => {
  let [x, y, z] = p;
  const [rx, ry, rz] = rot;

  // Rotate X
  if (rx !== 0) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny; z = nz;
  }
  // Rotate Z
  if (rz !== 0) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx; y = ny;
  }
  // Rotate Y
  if (ry !== 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx; z = nz;
  }
  return [x + pos[0], y + pos[1], z + pos[2]];
};

// Procedural 3D Compound Tomato Leaf Mesh Builder (5 serrated leaflets + curved petiole)
const buildCompoundTomatoLeafMesh = () => {
  const triangles = [];

  // 1. Curved central petiole stem (hexagonal tube segments)
  const stemPoints = [
    [-1.48, -0.18, 0],
    [-1.02, -0.04, 0],
    [-0.55, 0.06, 0],
    [0.18, 0.11, 0],
    [0.86, 0.08, 0]
  ];
  const radialSegs = 6;
  const stemRings = stemPoints.map((pt, idx) => {
    const r = lerp(0.05, 0.028, idx / (stemPoints.length - 1));
    const ring = [];
    for (let k = 0; k < radialSegs; k++) {
      const ang = (k / radialSegs) * Math.PI * 2;
      ring.push([pt[0], pt[1] + Math.cos(ang) * r, pt[2] + Math.sin(ang) * r]);
    }
    return ring;
  });

  for (let i = 0; i < stemRings.length - 1; i++) {
    const rA = stemRings[i];
    const rB = stemRings[i + 1];
    for (let k = 0; k < radialSegs; k++) {
      const kn = (k + 1) % radialSegs;
      triangles.push({
        kind: 'stem',
        v0: rA[k],
        v1: rB[k],
        v2: rB[kn]
      });
      triangles.push({
        kind: 'stem',
        v0: rA[k],
        v1: rB[kn],
        v2: rA[kn]
      });
    }
  }

  // 2. Helper to build a single organic serrated 3D leaflet grid
  const addLeaflet = (leafletIdx, length, maxWidth, pos, rot) => {
    const segU = 14;
    const segV = 8;

    // Serrated half-width contour function along u in [0, 1]
    const halfWidthAt = (u) => {
      if (u <= 0.001 || u >= 0.999) return 0;
      const baseEnv = Math.sin(Math.pow(u, 0.78) * Math.PI);
      // 5 distinct tomato leaflet serrations
      const toothPhase = (u * 5.2) % 1;
      const serration = 0.84 + 0.22 * (toothPhase < 0.7 ? toothPhase / 0.7 : (1 - toothPhase) / 0.3);
      return maxWidth * 0.5 * baseEnv * serration;
    };

    const grid = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const hw = halfWidthAt(u);
      const row = [];
      for (let iv = 0; iv <= segV; iv++) {
        const vNorm = (iv / segV) * 2 - 1; // -1..1
        const lx = u * length;
        const lz = vNorm * hw;
        // Organic 3D curvature: upward arch along length + V-fold from midrib + gentle tip droop
        const archY = Math.sin(u * Math.PI) * 0.14 - u * u * 0.09;
        const foldY = Math.abs(vNorm) * hw * 0.24;
        const rippleY = Math.sin(u * 14 + vNorm * 2.5) * 0.012;
        const ly = archY + foldY + rippleY;
        const worldPt = transformPoint([lx, ly, lz], pos, rot);
        row.push({ pt: worldPt, u, v: vNorm * 0.5 + 0.5 });
      }
      grid.push(row);
    }

    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = grid[iu][iv];
        const b = grid[iu + 1][iv];
        const c = grid[iu + 1][iv + 1];
        const d = grid[iu][iv + 1];

        const pushTri = (p0, p1, p2) => {
          const uAvg = (p0.u + p1.u + p2.u) / 3;
          const vAvg = (p0.v + p1.v + p2.v) / 3;
          triangles.push({
            kind: 'leaf',
            leafletIdx,
            u: uAvg,
            v: vAvg,
            v0: p0.pt,
            v1: p1.pt,
            v2: p2.pt
          });
        };

        pushTri(a, b, c);
        pushTri(a, c, d);
      }
    }
  };

  // Terminal leaflet (chóp lá)
  addLeaflet(0, 1.32, 0.72, [0.82, 0.08, 0], [0, 0, -0.06]);
  // Front pair of lateral leaflets
  addLeaflet(1, 1.08, 0.58, [0.16, 0.11, 0.05], [0.1, -1.04, -0.05]);
  addLeaflet(2, 1.08, 0.58, [0.16, 0.11, -0.05], [-0.1, 1.04, -0.05]);
  // Back pair of lateral leaflets
  addLeaflet(3, 0.94, 0.5, [-0.56, 0.05, 0.04], [0.14, -1.2, -0.03]);
  addLeaflet(4, 0.94, 0.5, [-0.56, 0.05, -0.04], [-0.14, 1.2, -0.03]);

  return triangles;
};

// Evaluate procedural leaf color (Top vs Underside + Disease State + Venation)
const evaluateLeafSurfaceColor = (u, v, leafletIdx, state, isUnderside) => {
  // Base healthy colors
  let rgb = isUnderside ? [102, 146, 84] : [33, 124, 54];

  // Subtle natural variation across leaflets
  const shadeShift = (leafletIdx % 2 === 0 ? 4 : -4);
  rgb = [rgb[0] + shadeShift, rgb[1] + shadeShift, rgb[2]];

  // Midrib & lateral veins
  const distMidrib = Math.abs(v - 0.5);
  const veinMaskMid = clamp(1 - distMidrib / 0.055, 0, 1);
  const lateralWave = Math.abs(Math.sin((u * 7.5 - Math.abs(v - 0.5) * 4.2) * Math.PI));
  const veinMaskLat = lateralWave < 0.12 && u > 0.08 && u < 0.92 ? 0.55 : 0;
  const veinStrength = Math.max(veinMaskMid * 0.75, veinMaskLat * 0.35);

  const veinColor = isUnderside ? [162, 202, 138] : [86, 174, 98];
  rgb = lerpRGB(rgb, veinColor, veinStrength);

  if (state === 'early-blight') {
    // Concentric target-ring spots with chlorotic yellow halos
    const spots =
      leafletIdx === 0
        ? [
            { cu: 0.44, cv: 0.58, r: 0.17 },
            { cu: 0.76, cv: 0.36, r: 0.12 }
          ]
        : leafletIdx === 1 || leafletIdx === 2
        ? [
            { cu: 0.52, cv: 0.44, r: 0.16 },
            { cu: 0.28, cv: 0.62, r: 0.11 }
          ]
        : [{ cu: 0.55, cv: 0.5, r: 0.14 }];

    for (const s of spots) {
      const d = Math.hypot((u - s.cu) * 1.15, v - s.cv);
      if (d < s.r * 1.55) {
        if (d < s.r * 0.85) {
          // Concentric brown rings
          const ringBand = Math.sin((d / s.r) * Math.PI * 5);
          const darkBrown = isUnderside ? [108, 68, 40] : [76, 38, 18];
          const midBrown = isUnderside ? [132, 86, 48] : [124, 66, 26];
          rgb = ringBand > 0 ? darkBrown : midBrown;
        } else {
          // Yellow chlorotic halo
          const t = clamp(1 - (d - s.r * 0.85) / (s.r * 0.7), 0, 1);
          rgb = lerpRGB(rgb, [218, 188, 44], t * 0.85);
        }
      }
    }

    // Necrotic dried margin near tip
    if (u > 0.78 && Math.abs(v - 0.5) > 0.12) {
      const edgeT = clamp((u - 0.78) / 0.22, 0, 1);
      rgb = lerpRGB(rgb, [104, 58, 24], edgeT * 0.8);
    }
  } else if (state === 'late-blight') {
    // Large dark water-soaked blotches; fuzzy white spore ring on underside
    const patches =
      leafletIdx === 0
        ? [{ cu: 0.62, cv: 0.46, ru: 0.28, rv: 0.26 }]
        : leafletIdx === 2
        ? [{ cu: 0.54, cv: 0.52, ru: 0.3, rv: 0.28 }]
        : leafletIdx === 1
        ? [{ cu: 0.45, cv: 0.45, ru: 0.24, rv: 0.22 }]
        : [{ cu: 0.6, cv: 0.5, ru: 0.2, rv: 0.2 }];

    for (const p of patches) {
      const d = Math.hypot((u - p.cu) / p.ru, (v - p.cv) / p.rv);
      if (d < 1.28) {
        if (d < 0.88) {
          // Dark water-soaked blighted tissue
          rgb = isUnderside ? [64, 44, 30] : [44, 28, 18];
        } else if (isUnderside) {
          // Distinct white/silver-white downy fungal sporulation ring on underside
          const sporeT = clamp(1 - Math.abs(d - 1.02) / 0.22, 0, 1);
          rgb = lerpRGB(rgb, [242, 246, 244], sporeT * 0.94);
        } else {
          // Pale olive water-soaked transition edge on top
          const edgeT = clamp(1 - (d - 0.88) / 0.4, 0, 1);
          rgb = lerpRGB(rgb, [122, 146, 84], edgeT * 0.75);
        }
      }
    }
  }

  return rgb;
};

// Lightweight Binary .GLB (glTF 2.0) Mesh Parser for optional user upload
const parseBasicGlbFile = (arrayBuffer) => {
  const view = new DataView(arrayBuffer);
  if (arrayBuffer.byteLength < 20) {
    throw new Error('Tệp .GLB quá nhỏ hoặc không hợp lệ.');
  }
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('Không đúng định dạng nhị phân glTF 2.0 (.glb).');
  }

  let offset = 12;
  let jsonDoc = null;
  let binBuffer = null;

  while (offset + 8 <= arrayBuffer.byteLength) {
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    if (chunkType === 0x4e4f534a) {
      const decoder = new TextDecoder('utf-8');
      jsonDoc = JSON.parse(
        decoder.decode(new Uint8Array(arrayBuffer, chunkStart, chunkLength))
      );
    } else if (chunkType === 0x004e4942) {
      binBuffer = arrayBuffer.slice(chunkStart, chunkStart + chunkLength);
    }
    offset = chunkStart + chunkLength;
  }

  if (!jsonDoc || !binBuffer || !jsonDoc.meshes?.length) {
    throw new Error('Tệp .GLB không chứa dữ liệu lưới 3D (mesh) hợp lệ.');
  }

  const rawTris = [];
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  const getAccessorData = (accessorIdx) => {
    const acc = jsonDoc.accessors[accessorIdx];
    const bv = jsonDoc.bufferViews[acc.bufferView];
    const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const compSize =
      acc.componentType === 5126
        ? 4
        : acc.componentType === 5125
        ? 4
        : acc.componentType === 5123
        ? 2
        : 1;
    const typeCount =
      acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : 1;
    const total = acc.count * typeCount;

    if (acc.componentType === 5126) {
      return new Float32Array(binBuffer, byteOffset, total);
    }
    if (acc.componentType === 5125) {
      return new Uint32Array(binBuffer, byteOffset, total);
    }
    if (acc.componentType === 5123) {
      return new Uint16Array(binBuffer, byteOffset, total);
    }
    return new Uint8Array(binBuffer, byteOffset, total);
  };

  const MAX_TRIS = 4200;
  for (const mesh of jsonDoc.meshes) {
    for (const prim of mesh.primitives || []) {
      if (prim.extensions?.KHR_draco_mesh_compression) {
        throw new Error(
          'Tệp .GLB đang sử dụng nén Draco. Vui lòng xuất tệp .GLB không nén để xem trước trực tiếp.'
        );
      }
      if (prim.attributes?.POSITION === undefined) continue;
      const positions = getAccessorData(prim.attributes.POSITION);
      const indices =
        prim.indices !== undefined ? getAccessorData(prim.indices) : null;

      const triCount = indices
        ? Math.floor(indices.length / 3)
        : Math.floor(positions.length / 9);
      const step = Math.max(1, Math.ceil(triCount / MAX_TRIS));

      for (let t = 0; t < triCount && rawTris.length < MAX_TRIS; t += step) {
        const i0 = indices ? indices[t * 3] : t * 3;
        const i1 = indices ? indices[t * 3 + 1] : t * 3 + 1;
        const i2 = indices ? indices[t * 3 + 2] : t * 3 + 2;
        const v0 = [positions[i0 * 3], positions[i0 * 3 + 1], positions[i0 * 3 + 2]];
        const v1 = [positions[i1 * 3], positions[i1 * 3 + 1], positions[i1 * 3 + 2]];
        const v2 = [positions[i2 * 3], positions[i2 * 3 + 1], positions[i2 * 3 + 2]];

        for (const v of [v0, v1, v2]) {
          if (v[0] < minX) minX = v[0];
          if (v[1] < minY) minY = v[1];
          if (v[2] < minZ) minZ = v[2];
          if (v[0] > maxX) maxX = v[0];
          if (v[1] > maxY) maxY = v[1];
          if (v[2] > maxZ) maxZ = v[2];
        }
        rawTris.push({ kind: 'custom', v0, v1, v2 });
      }
    }
  }

  if (rawTris.length === 0) {
    throw new Error('Không tìm thấy hình học tam giác trong tệp .GLB.');
  }

  // Normalize & center model to fit nicely in viewport
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const maxDim = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 1;
  const scale = 2.9 / maxDim;

  return rawTris.map((t) => ({
    kind: 'custom',
    v0: [(t.v0[0] - cx) * scale, (t.v0[1] - cy) * scale, (t.v0[2] - cz) * scale],
    v1: [(t.v1[0] - cx) * scale, (t.v1[1] - cy) * scale, (t.v1[2] - cz) * scale],
    v2: [(t.v2[0] - cx) * scale, (t.v2[1] - cy) * scale, (t.v2[2] - cz) * scale]
  }));
};

// ============================================================================
// COMPONENT: INSTANT 3D TOMATO LEAF INSPECTOR
// ============================================================================
const TomatoLeaf3DInspector = ({ onToast }) => {
  const viewportRef = useRef(null);
  const canvasRef = useRef(null);
  const glbInputRef = useRef(null);

  const [leafState, setLeafState] = useState('early-blight');
  const [selectedHotspotId, setSelectedHotspotId] = useState(null);
  const [hotspotCoords, setHotspotCoords] = useState([]);
  const [isUndersideView, setIsUndersideView] = useState(false);
  const [customGlbName, setCustomGlbName] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const leafMeshRef = useRef(null);
  const customMeshRef = useRef(null);
  const leafStateRef = useRef(leafState);
  const customModeRef = useRef(false);

  useEffect(() => {
    leafStateRef.current = leafState;
  }, [leafState]);

  const cameraRef = useRef({
    theta: 0.52,
    phi: 0.94,
    radius: 4.4,
    target: [0.28, 0.04, 0],
    desiredTheta: 0.52,
    desiredPhi: 0.94,
    desiredRadius: 4.4,
    desiredTarget: [0.28, 0.04, 0],
    isDragging: false,
    lastX: 0,
    lastY: 0
  });

  // Build procedural 3D leaf synchronously once
  if (!leafMeshRef.current) {
    leafMeshRef.current = buildCompoundTomatoLeafMesh();
  }

  // Synchronous 3D Render Loop (Instant startup, zero CDN, zero loading hang)
  useEffect(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!canvas || !viewport) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = viewport.clientWidth || 520;
    let height = viewport.clientHeight || 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      if (!viewportRef.current || !canvasRef.current) return;
      width = viewportRef.current.clientWidth || 520;
      height = viewportRef.current.clientHeight || 340;
      canvasRef.current.width = Math.floor(width * dpr);
      canvasRef.current.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();

    const resizeObs = new ResizeObserver(syncSize);
    resizeObs.observe(viewport);

    // Light directions
    const keyLightDir = vecNorm([0.55, 0.8, 0.45]);
    const fillLightDir = vecNorm([-0.6, 0.25, -0.45]);
    const undersideLightDir = vecNorm([0.1, -0.92, 0.35]);

    let frameCounter = 0;

    const renderFrame = () => {
      animId = requestAnimationFrame(renderFrame);
      const cs = cameraRef.current;

      // Smooth orbit damping
      cs.theta += (cs.desiredTheta - cs.theta) * 0.11;
      cs.phi += (cs.desiredPhi - cs.phi) * 0.11;
      cs.radius += (cs.desiredRadius - cs.radius) * 0.11;
      cs.target[0] += (cs.desiredTarget[0] - cs.target[0]) * 0.11;
      cs.target[1] += (cs.desiredTarget[1] - cs.target[1]) * 0.11;
      cs.target[2] += (cs.desiredTarget[2] - cs.target[2]) * 0.11;

      const sinPhi = Math.sin(cs.phi);
      const camPos = [
        cs.target[0] + cs.radius * sinPhi * Math.sin(cs.theta),
        cs.target[1] + cs.radius * Math.cos(cs.phi),
        cs.target[2] + cs.radius * sinPhi * Math.cos(cs.theta)
      ];

      // Camera basis vectors
      const forward = vecNorm(vecSub(cs.target, camPos));
      const worldUp = [0, 1, 0];
      let right = vecCross(forward, worldUp);
      if (Math.hypot(right[0], right[1], right[2]) < 0.0001) {
        right = [1, 0, 0];
      } else {
        right = vecNorm(right);
      }
      const up = vecCross(right, forward);

      const fovScale = Math.min(width, height) * 1.18;
      const halfW = width * 0.5;
      const halfH = height * 0.5;

      const projectPoint = (pt) => {
        const rel = vecSub(pt, camPos);
        const cx = vecDot(rel, right);
        const cy = vecDot(rel, up);
        const cz = vecDot(rel, forward);
        if (cz <= 0.12) return null;
        return {
          x: halfW + (cx / cz) * fovScale,
          y: halfH - (cy / cz) * fovScale,
          z: cz
        };
      };

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Soft ground shadow ellipse underneath leaf
      const shadowProj = projectPoint([0.25, -0.58, 0]);
      if (shadowProj && camPos[1] > -0.3) {
        const sScale = clamp(fovScale / shadowProj.z, 30, 260);
        ctx.save();
        ctx.translate(shadowProj.x, shadowProj.y);
        ctx.scale(1.6, 0.55);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, sScale * 0.65);
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.12)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, sScale * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const activeMesh =
        customModeRef.current && customMeshRef.current
          ? customMeshRef.current
          : leafMeshRef.current;
      const currentState = leafStateRef.current;

      const drawList = [];
      for (let i = 0; i < activeMesh.length; i++) {
        const tri = activeMesh[i];
        const p0 = projectPoint(tri.v0);
        const p1 = projectPoint(tri.v1);
        const p2 = projectPoint(tri.v2);
        if (!p0 || !p1 || !p2) continue;

        const e1 = vecSub(tri.v1, tri.v0);
        const e2 = vecSub(tri.v2, tri.v0);
        const rawNormal = vecCross(e1, e2);
        const normal = vecNorm(rawNormal);

        // View vector from triangle to camera
        const center = [
          (tri.v0[0] + tri.v1[0] + tri.v2[0]) / 3,
          (tri.v0[1] + tri.v1[1] + tri.v2[1]) / 3,
          (tri.v0[2] + tri.v1[2] + tri.v2[2]) / 3
        ];
        const toCam = vecNorm(vecSub(camPos, center));
        const facing = vecDot(normal, toCam);

        // Cull backfaces for closed stem / custom solid meshes
        if (tri.kind === 'stem' && facing < -0.15) continue;

        const isUnderside = tri.kind === 'leaf' && facing < 0;
        const shadeNormal = isUnderside
          ? [-normal[0], -normal[1], -normal[2]]
          : normal;

        // Lighting calculation
        const keyDiff = Math.max(0, vecDot(shadeNormal, keyLightDir));
        const fillDiff = Math.max(0, vecDot(shadeNormal, fillLightDir));
        const underDiff = Math.max(0, vecDot(shadeNormal, undersideLightDir));
        const lightIntensity = clamp(
          0.38 + keyDiff * 0.62 + fillDiff * 0.22 + underDiff * 0.34,
          0.3,
          1.22
        );

        let baseRGB;
        if (tri.kind === 'stem') {
          baseRGB = [46, 110, 48];
        } else if (tri.kind === 'custom') {
          baseRGB = [52, 134, 72];
        } else {
          baseRGB = evaluateLeafSurfaceColor(
            tri.u,
            tri.v,
            tri.leafletIdx,
            currentState,
            isUnderside
          );
        }

        const r = Math.round(clamp(baseRGB[0] * lightIntensity, 0, 255));
        const g = Math.round(clamp(baseRGB[1] * lightIntensity, 0, 255));
        const b = Math.round(clamp(baseRGB[2] * lightIntensity, 0, 255));

        drawList.push({
          p0,
          p1,
          p2,
          depth: (p0.z + p1.z + p2.z) / 3,
          color: `rgb(${r},${g},${b})`
        });
      }

      // Painter's algorithm: farthest first
      drawList.sort((a, b) => b.depth - a.depth);

      ctx.lineJoin = 'round';
      ctx.lineWidth = 0.65;
      for (let i = 0; i < drawList.length; i++) {
        const d = drawList[i];
        ctx.beginPath();
        ctx.moveTo(d.p0.x, d.p0.y);
        ctx.lineTo(d.p1.x, d.p1.y);
        ctx.lineTo(d.p2.x, d.p2.y);
        ctx.closePath();
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.strokeStyle = d.color;
        ctx.stroke();
      }

      // Project 3D Hotspots to 2D overlay (every 2 frames)
      frameCounter++;
      if (frameCounter % 2 === 0) {
        const camBelow = camPos[1] < -0.05;
        setIsUndersideView(camBelow);

        if (!customModeRef.current) {
          const projected = LEAF_3D_HOTSPOTS.map((hs) => {
            const p = projectPoint(hs.position);
            if (!p) return { id: hs.id, x: 0, y: 0, visible: false, dimmed: true };
            const isSameSide =
              (hs.side === 'top' && !camBelow) ||
              (hs.side === 'bottom' && camBelow);
            return {
              id: hs.id,
              x: p.x,
              y: p.y,
              visible: p.x > 16 && p.x < width - 16 && p.y > 16 && p.y < height - 16,
              dimmed: !isSameSide
            };
          });
          setHotspotCoords(projected);
        }
      }
    };

    renderFrame();

    // Pointer & Wheel controls
    const onPointerDown = (e) => {
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      cameraRef.current.isDragging = true;
      cameraRef.current.lastX = cx;
      cameraRef.current.lastY = cy;
    };
    const onPointerMove = (e) => {
      if (!cameraRef.current.isDragging) return;
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = cx - cameraRef.current.lastX;
      const dy = cy - cameraRef.current.lastY;
      cameraRef.current.lastX = cx;
      cameraRef.current.lastY = cy;

      cameraRef.current.desiredTheta -= dx * 0.009;
      cameraRef.current.desiredPhi = clamp(
        cameraRef.current.desiredPhi - dy * 0.009,
        0.22,
        Math.PI - 0.22
      );
    };
    const onPointerUp = () => {
      cameraRef.current.isDragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      cameraRef.current.desiredRadius = clamp(
        cameraRef.current.desiredRadius + e.deltaY * 0.0032,
        1.9,
        6.4
      );
    };

    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(animId);
      resizeObs.disconnect();
      canvas.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      canvas.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [isExpanded]);

  // Camera action handlers
  const handleResetCamera = () => {
    setSelectedHotspotId(null);
    const cs = cameraRef.current;
    cs.desiredTheta = 0.52;
    cs.desiredPhi = 0.94;
    cs.desiredRadius = 4.4;
    cs.desiredTarget = [0.28, 0.04, 0];
  };

  const handleFlipUnderside = () => {
    const cs = cameraRef.current;
    cs.desiredPhi = isUndersideView ? 0.94 : 2.38;
    cs.desiredRadius = 4.2;
  };

  const handleZoomStep = (delta) => {
    cameraRef.current.desiredRadius = clamp(
      cameraRef.current.desiredRadius + delta,
      1.9,
      6.4
    );
  };

  const handleFocusHotspot = (hs) => {
    setSelectedHotspotId(hs.id);
    const cs = cameraRef.current;
    cs.desiredTheta = hs.cameraOffset.theta;
    cs.desiredPhi = hs.cameraOffset.phi;
    cs.desiredRadius = hs.cameraOffset.radius;
    cs.desiredTarget = [...hs.position];
  };

  // Optional .GLB Upload Handler
  const handleGlbUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const parsedTris = parseBasicGlbFile(buffer);
      customMeshRef.current = parsedTris;
      customModeRef.current = true;
      setCustomGlbName(file.name);
      setSelectedHotspotId(null);
      handleResetCamera();
      onToast?.(`Đã nạp lưới 3D từ tệp: ${file.name}`, 'success');
    } catch (err) {
      onToast?.(
        err?.message || 'Không thể đọc tệp .GLB này. Vui lòng thử tệp glTF 2.0 (.glb) tiêu chuẩn.',
        'warning'
      );
    }
  };

  const handleRestoreBuiltInLeaf = () => {
    customModeRef.current = false;
    customMeshRef.current = null;
    setCustomGlbName('');
    handleResetCamera();
  };

  const activeHotspot = LEAF_3D_HOTSPOTS.find((h) => h.id === selectedHotspotId);
  const activeDetail = activeHotspot?.details?.[leafState];

  const stateTabs = [
    { id: 'early-blight', label: 'Đốm vòng' },
    { id: 'late-blight', label: 'Mốc sương' },
    { id: 'healthy', label: 'Lá khỏe mạnh' }
  ];

  const inspectorCard = (
    <div
      className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col ${
        isExpanded ? 'w-full max-w-5xl max-h-[92vh]' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Box className="w-4 h-4 text-green-700" />
          <span className="text-xs font-bold text-slate-800">
            Trình soi lá cà chua 3D (360°)
          </span>
          {customGlbName && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-green-50 text-green-800 border border-green-200 truncate max-w-[150px]">
              {customGlbName}
            </span>
          )}
        </div>

        {!customGlbName ? (
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
            {stateTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeafState(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  leafState === tab.id
                    ? 'bg-green-800 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleRestoreBuiltInLeaf}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-green-800 text-white hover:bg-green-900 transition-colors"
          >
            Quay lại lá 3D mặc định
          </button>
        )}
      </div>

      {/* 3D Canvas Viewport */}
      <div
        ref={viewportRef}
        className={`relative select-none overflow-hidden ${
          isExpanded ? 'h-[52vh] min-h-[380px]' : 'h-[320px] sm:h-[360px]'
        }`}
        style={{
          backgroundColor: '#f8fafc',
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />

        {/* 2D Projected 3D Hotspot Pins */}
        {!customGlbName &&
          hotspotCoords.map((coord) => {
            if (!coord.visible) return null;
            const hs = LEAF_3D_HOTSPOTS.find((h) => h.id === coord.id);
            const isSelected = selectedHotspotId === coord.id;
            return (
              <button
                key={coord.id}
                type="button"
                onClick={() => handleFocusHotspot(hs)}
                style={{
                  left: `${coord.x}px`,
                  top: `${coord.y}px`,
                  transform: 'translate(-50%, -50%)'
                }}
                className={`absolute z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-sm transition-all ${
                  isSelected
                    ? 'bg-green-800 text-white border-green-900 scale-105 z-20'
                    : hs.side === 'bottom'
                    ? 'bg-amber-50/95 text-amber-900 border-amber-300 hover:bg-amber-100'
                    : 'bg-white/95 text-slate-800 border-slate-300 hover:border-green-700 hover:text-green-800'
                } ${coord.dimmed && !isSelected ? 'opacity-45 hover:opacity-95' : 'opacity-100'}`}
                title={`Nhấn để soi: ${hs.label}`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isSelected
                      ? 'bg-green-300'
                      : hs.side === 'bottom'
                      ? 'bg-amber-600'
                      : 'bg-green-700'
                  }`}
                />
                <span className="whitespace-nowrap hidden sm:inline">
                  {hs.shortTag}
                </span>
              </button>
            );
          })}

        {/* Top-Left Side Indicator */}
        <div className="absolute top-3 left-3 z-20 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/95 text-slate-700 border border-slate-200 shadow-sm">
            <Eye className="w-3 h-3 text-green-700" />
            {isUndersideView ? 'Đang xem mặt dưới lá' : 'Đang xem mặt trên lá'}
          </span>
        </div>

        {/* Top-Right Zoom & Expand Controls */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleZoomStep(-0.55)}
            className="p-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-700 border border-slate-200 shadow-sm transition-colors"
            title="Phóng to"
            aria-label="Phóng to mô hình 3D"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(0.55)}
            className="p-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-700 border border-slate-200 shadow-sm transition-colors"
            title="Thu nhỏ"
            aria-label="Thu nhỏ mô hình 3D"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="p-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-700 border border-slate-200 shadow-sm transition-colors"
            title={isExpanded ? 'Thu gọn' : 'Mở rộng toàn màn hình'}
            aria-label={isExpanded ? 'Thu gọn' : 'Mở rộng toàn màn hình'}
          >
            {isExpanded ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Bottom Interaction Hint */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <span className="px-3 py-1 rounded-full bg-slate-900/75 text-white text-[11px] whitespace-nowrap">
            Kéo để xoay 360° • Cuộn để phóng to • Chọn điểm để soi chi tiết
          </span>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đặt lại góc nhìn
          </button>
          <button
            type="button"
            onClick={handleFlipUnderside}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            {isUndersideView ? 'Xem mặt trên' : 'Xem mặt dưới'}
          </button>
        </div>

        <div>
          <input
            ref={glbInputRef}
            type="file"
            accept=".glb"
            onChange={handleGlbUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => glbInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-green-800 bg-green-50 hover:bg-green-100 border border-green-200 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Thử file .GLB
          </button>
        </div>
      </div>

      {/* Hotspot Detail Panel */}
      {activeHotspot && activeDetail && !customGlbName && (
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-green-800">
                Chi tiết vùng đang soi
              </span>
              <h3 className="text-sm font-bold text-slate-900">
                {activeHotspot.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHotspotId(null)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              aria-label="Đóng chi tiết vùng soi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <span className="font-semibold text-slate-800 block mb-1">
                Triệu chứng nhận diện
              </span>
              <p className="text-slate-600 leading-relaxed">{activeDetail.symptom}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <span className="font-semibold text-slate-800 block mb-1">
                Nguyên nhân
              </span>
              <p className="text-slate-600 leading-relaxed">{activeDetail.cause}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-3">
              <span className="font-semibold text-green-800 block mb-1">
                Dấu hiệu mô hình AI chú ý
              </span>
              <p className="text-slate-600 leading-relaxed">{activeDetail.aiCue}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isExpanded) {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        onClick={() => setIsExpanded(false)}
      >
        <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
          {inspectorCard}
        </div>
      </div>
    );
  }

  return inspectorCard;
};

// ============================================================================
// QUICK SAMPLE IMAGES (4 mẫu thử nhanh)
// ============================================================================
const SAMPLE_IMAGES = [
  {
    id: 'sample-early-blight',
    title: 'Mẫu 1: Đốm vòng',
    subtitle: 'Early Blight',
    fileName: 'mau_la_dom_vong.jpg',
    fileSize: '980 KB',
    dimensions: '1024 × 768 px',
    visualType: 'early-blight',
    mockResult: {
      diseaseId: 'early-blight',
      confidence: 0.864,
      inferenceTimeMs: 38,
      topPredictions: [
        { diseaseId: 'early-blight', nameVi: 'Bệnh đốm vòng (Đốm sớm)', nameEn: 'Early Blight', confidence: 0.864 },
        { diseaseId: 'septoria-leaf-spot', nameVi: 'Bệnh đốm lá Septoria', nameEn: 'Septoria Leaf Spot', confidence: 0.088 },
        { diseaseId: 'late-blight', nameVi: 'Bệnh mốc sương', nameEn: 'Late Blight', confidence: 0.031 }
      ]
    }
  },
  {
    id: 'sample-late-blight',
    title: 'Mẫu 2: Mốc sương',
    subtitle: 'Late Blight',
    fileName: 'mau_la_moc_suong.jpg',
    fileSize: '1.24 MB',
    dimensions: '1024 × 768 px',
    visualType: 'late-blight',
    mockResult: {
      diseaseId: 'late-blight',
      confidence: 0.894,
      inferenceTimeMs: 42,
      topPredictions: [
        { diseaseId: 'late-blight', nameVi: 'Bệnh mốc sương', nameEn: 'Late Blight', confidence: 0.894 },
        { diseaseId: 'early-blight', nameVi: 'Bệnh đốm vòng (Đốm sớm)', nameEn: 'Early Blight', confidence: 0.068 },
        { diseaseId: 'bacterial-spot', nameVi: 'Bệnh đốm vi khuẩn', nameEn: 'Bacterial Spot', confidence: 0.024 }
      ]
    }
  },
  {
    id: 'sample-healthy',
    title: 'Mẫu 3: Lá khỏe mạnh',
    subtitle: 'Healthy Leaf',
    fileName: 'mau_la_khoe_manh.png',
    fileSize: '1.12 MB',
    dimensions: '1200 × 900 px',
    visualType: 'healthy',
    mockResult: {
      diseaseId: 'healthy',
      confidence: 0.931,
      inferenceTimeMs: 34,
      topPredictions: [
        { diseaseId: 'healthy', nameVi: 'Lá khỏe mạnh', nameEn: 'Healthy Leaf', confidence: 0.931 },
        { diseaseId: 'yellow-leaf-curl', nameVi: 'Bệnh xoăn vàng lá (TYLCV)', nameEn: 'Tomato Yellow Leaf Curl Virus', confidence: 0.039 },
        { diseaseId: 'early-blight', nameVi: 'Bệnh đốm vòng (Đốm sớm)', nameEn: 'Early Blight', confidence: 0.017 }
      ]
    }
  },
  {
    id: 'sample-low-conf',
    title: 'Mẫu 4: Ảnh mờ',
    subtitle: 'Độ tin cậy thấp',
    fileName: 'mau_anh_mo_thieu_sang.jpg',
    fileSize: '640 KB',
    dimensions: '640 × 480 px',
    visualType: 'blurry',
    mockResult: {
      diseaseId: 'early-blight',
      confidence: 0.465,
      inferenceTimeMs: 47,
      topPredictions: [
        { diseaseId: 'early-blight', nameVi: 'Bệnh đốm vòng (Đốm sớm)', nameEn: 'Early Blight', confidence: 0.465 },
        { diseaseId: 'late-blight', nameVi: 'Bệnh mốc sương', nameEn: 'Late Blight', confidence: 0.312 },
        { diseaseId: 'septoria-leaf-spot', nameVi: 'Bệnh đốm lá Septoria', nameEn: 'Septoria Leaf Spot', confidence: 0.148 }
      ]
    }
  }
];

const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// ============================================================================
// UI SUB-COMPONENTS: LOGO, SEVERITY BADGE, TOASTS
// ============================================================================
const TomatoCareLogo = () => (
  <div className="flex items-center gap-2.5 select-none">
    <div className="w-9 h-9 rounded-lg bg-green-800 flex items-center justify-center shadow-sm">
      <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M7 24C7 14 14 7 25 7C25 18 18 25 7 24Z"
          fill="#dcfce7"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M7 24L18 13"
          stroke="#166534"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="21" cy="11" r="2" fill="#166534" />
      </svg>
    </div>
    <div className="flex flex-col leading-tight">
      <span className="text-base font-bold tracking-tight text-slate-900">
        TomatoCare <span className="text-green-700">AI</span>
      </span>
      <span className="text-[11px] font-medium text-slate-500">
        Nhận diện bệnh lá cà chua
      </span>
    </div>
  </div>
);

const SeverityBadge = ({ level, label }) => {
  const styles = {
    high: 'bg-red-50 text-red-700 border-red-200',
    medium: 'bg-amber-50 text-amber-800 border-amber-200',
    safe: 'bg-green-50 text-green-800 border-green-200'
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        styles[level] || styles.medium
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          level === 'high' ? 'bg-red-600' : level === 'safe' ? 'bg-green-600' : 'bg-amber-600'
        }`}
      />
      {label}
    </span>
  );
};

const ToastContainer = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
          error: <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
          info: <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
        };
        const borderMap = {
          success: 'border-green-200 bg-white',
          warning: 'border-amber-200 bg-white',
          error: 'border-red-200 bg-white',
          info: 'border-slate-200 bg-white'
        };
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-3.5 rounded-xl border shadow-lg transition-all duration-200 ${
              borderMap[toast.type] || borderMap.info
            }`}
          >
            {iconMap[toast.type] || iconMap.info}
            <div className="flex-1 text-sm text-slate-700 leading-snug">{toast.message}</div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Detect & Result state
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState(0);

  // Result state
  const [predictionResult, setPredictionResult] = useState(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState(70);
  const [resultZoomLevel, setResultZoomLevel] = useState(1);
  const [knowledgeTab, setKnowledgeTab] = useState('overview');
  const [feedbackChoice, setFeedbackChoice] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Disease Library state
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryCategory, setLibraryCategory] = useState('Tất cả');
  const [selectedDiseaseModal, setSelectedDiseaseModal] = useState(null);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // Load Google Font 'Be Vietnam Pro'
  useEffect(() => {
    const linkId = 'be-vietnam-pro-font';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  const addToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const navigateTo = (page) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  // ==========================================================================
  // FILE VALIDATION & CAMERA HANDLERS
  // ==========================================================================
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  const processUploadedFile = (file) => {
    setUploadError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      const msg =
        'Định dạng ảnh không hợp lệ. Vui lòng chỉ chọn tệp JPEG, PNG hoặc WebP.';
      setUploadError(msg);
      addToast(msg, 'error');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      const msg = `Dung lượng ảnh (${formatFileSize(file.size)}) vượt quá giới hạn tối đa 5 MB. Vui lòng chọn ảnh nhẹ hơn.`;
      setUploadError(msg);
      addToast(msg, 'error');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSelectedImage({
        type: 'upload',
        previewUrl,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        dimensions: `${img.naturalWidth} × ${img.naturalHeight} px`
      });
      addToast('Đã tải ảnh lên thành công. Nhấn "Bắt đầu nhận diện" để phân tích.', 'success');
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      const msg = 'Không thể đọc nội dung tệp ảnh. Vui lòng thử ảnh khác.';
      setUploadError(msg);
      addToast(msg, 'error');
    };
    img.src = previewUrl;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processUploadedFile(file);
    e.target.value = '';
  };

  const handleCameraTrigger = () => {
    const hasMedia =
      typeof navigator !== 'undefined' &&
      (navigator.mediaDevices || /Android|iPhone|iPad/i.test(navigator.userAgent));
    if (!hasMedia) {
      addToast(
        'Thiết bị hiện tại không hỗ trợ camera trực tiếp. Bạn có thể chọn ảnh từ thư viện tệp.',
        'warning'
      );
    }
    cameraInputRef.current?.click();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processUploadedFile(file);
  };

  const handleSelectSample = (sample) => {
    setUploadError('');
    setSelectedImage({
      type: 'sample',
      visualType: sample.visualType,
      fileName: sample.fileName,
      fileSize: sample.fileSize,
      dimensions: sample.dimensions,
      sampleData: sample
    });
  };

  const handleClearImage = () => {
    if (selectedImage?.type === 'upload' && selectedImage.previewUrl) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }
    setSelectedImage(null);
    setUploadError('');
  };

  // ==========================================================================
  // STAGED MOCK PREDICTION FLOW
  // ==========================================================================
  const handleStartAnalysis = () => {
    if (!selectedImage || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalyzeStep(1);

    setTimeout(() => setAnalyzeStep(2), 420);
    setTimeout(() => setAnalyzeStep(3), 860);
    setTimeout(() => {
      let mockRes;
      if (selectedImage.type === 'sample' && selectedImage.sampleData) {
        mockRes = selectedImage.sampleData.mockResult;
      } else {
        mockRes = {
          diseaseId: 'early-blight',
          confidence: 0.812,
          inferenceTimeMs: 41,
          topPredictions: [
            { diseaseId: 'early-blight', nameVi: 'Bệnh đốm vòng (Đốm sớm)', nameEn: 'Early Blight', confidence: 0.812 },
            { diseaseId: 'septoria-leaf-spot', nameVi: 'Bệnh đốm lá Septoria', nameEn: 'Septoria Leaf Spot', confidence: 0.114 },
            { diseaseId: 'late-blight', nameVi: 'Bệnh mốc sương', nameEn: 'Late Blight', confidence: 0.045 }
          ]
        };
      }

      const matchedDisease =
        DISEASE_DATABASE.find((d) => d.id === mockRes.diseaseId) || DISEASE_DATABASE[0];

      setPredictionResult({
        image: selectedImage,
        disease: matchedDisease,
        confidence: mockRes.confidence,
        inferenceTimeMs: mockRes.inferenceTimeMs,
        topPredictions: mockRes.topPredictions,
        modelVersion: 'YOLO26m-mock-v0.1',
        taskType: 'Classification'
      });

      setResultZoomLevel(1);
      setKnowledgeTab('overview');
      setFeedbackChoice(null);
      setFeedbackComment('');
      setFeedbackSubmitted(false);
      setIsAnalyzing(false);
      setAnalyzeStep(0);
      setActivePage('result');
    }, 1280);
  };

  const filteredDiseases = useMemo(() => {
    return DISEASE_DATABASE.filter((item) => {
      const matchCategory =
        libraryCategory === 'Tất cả' || item.category === libraryCategory;
      const q = librarySearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.nameVi.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [librarySearch, libraryCategory]);

  // ==========================================================================
  // RENDER: HEADER
  // ==========================================================================
  const navItems = [
    { id: 'home', label: 'Trang chủ' },
    { id: 'detect', label: 'Nhận diện bệnh' },
    { id: 'library', label: 'Thư viện bệnh' }
  ];

  const renderHeader = () => (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 rounded-lg"
        >
          <TomatoCareLogo />
        </button>

        <nav className="hidden md:flex items-center gap-1" aria-label="Điều hướng chính">
          {navItems.map((item) => {
            const isActive =
              activePage === item.id ||
              (activePage === 'result' && item.id === 'detect');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-green-50 text-green-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200"
            title="Hệ thống đang sử dụng dịch vụ mô phỏng để kiểm thử giao diện"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            Chế độ mô phỏng
          </span>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Mở menu điều hướng"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
          {navItems.map((item) => {
            const isActive =
              activePage === item.id ||
              (activePage === 'result' && item.id === 'detect');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-green-50 text-green-800'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-slate-100">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
              Chế độ mô phỏng – chưa sử dụng AI thật
            </span>
          </div>
        </div>
      )}
    </header>
  );

  // ==========================================================================
  // RENDER: PAGE 1 - TRANG CHỦ (HOME)
  // ==========================================================================
  const renderHomePage = () => {
    const previewDiseases = DISEASE_DATABASE.slice(0, 4);

    return (
      <div className="space-y-16 sm:space-y-20 pb-16">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 border border-green-200 text-green-800 text-xs font-medium">
                  <Leaf className="w-3.5 h-3.5" />
                  Hệ thống AI hỗ trợ canh tác cà chua
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 leading-tight tracking-tight">
                  Nhận diện sớm bệnh trên lá cà chua với trí tuệ nhân tạo
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                  TomatoCare AI hỗ trợ người trồng cà chua kiểm tra nhanh dấu hiệu bệnh qua hình ảnh lá cây, cung cấp kết quả phân tích cùng hướng dẫn phòng ngừa tham khảo từ cơ sở dữ liệu chuẩn hóa.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigateTo('detect')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-green-800 hover:bg-green-900 text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    <ScanLine className="w-4 h-4" />
                    Bắt đầu nhận diện
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('library')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-300 transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    Xem thư viện bệnh
                  </button>
                </div>

                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  Mô hình Ultralytics YOLO đang trong quá trình huấn luyện và đánh giá. Giao diện hiện vận hành với chế độ mô phỏng.
                </p>
              </div>

              {/* Instant 3D Tomato Leaf Inspector */}
              <div className="lg:col-span-6">
                <TomatoLeaf3DInspector onToast={addToast} />
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Process Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Quy trình nhận diện 3 bước
            </h2>
            <p className="mt-2 text-slate-600">
              Quy trình gọn nhẹ giúp người dùng kiểm tra tình trạng lá ngay tại vườn trên điện thoại hoặc máy tính.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: <Camera className="w-5 h-5 text-green-700" />,
                title: 'Tải hoặc chụp ảnh lá',
                desc: 'Chọn ảnh lá cà chua rõ nét từ thiết bị hoặc chụp trực tiếp bằng camera. Hỗ trợ JPEG, PNG, WebP (tối đa 5 MB).'
              },
              {
                step: '02',
                icon: <Cpu className="w-5 h-5 text-green-700" />,
                title: 'Phân tích bằng mô hình YOLO',
                desc: 'Ảnh được kiểm tra hợp lệ tại ASP.NET Core API và chuyển qua FastAPI AI Service để suy luận đặc trưng vết bệnh.'
              },
              {
                step: '03',
                icon: <Stethoscope className="w-5 h-5 text-green-700" />,
                title: 'Nhận kết quả & hướng dẫn xử lý',
                desc: 'Hiển thị loại bệnh dự đoán, độ tin cậy, triệu chứng nhận biết và hướng xử lý tham khảo từ cơ sở dữ liệu.'
              }
            ].map((item) => (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-green-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-xs font-bold text-slate-400 tracking-wider">
                    BƯỚC {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Supported Diseases Preview */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Các nhóm bệnh lá cà chua hỗ trợ
              </h2>
              <p className="mt-2 text-slate-600">
                Danh sách các lớp bệnh chính thức sẽ được đồng bộ tự động từ metadata của file trọng số model sau khi hoàn tất huấn luyện.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('library')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 hover:text-green-900 shrink-0"
            >
              Xem toàn bộ thư viện
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {previewDiseases.map((disease) => (
              <div
                key={disease.id}
                onClick={() => {
                  setSelectedDiseaseModal(disease);
                  navigateTo('library');
                }}
                className="group cursor-pointer bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-green-300 hover:shadow-sm transition-all flex flex-col"
              >
                <div className="aspect-[16/11] bg-slate-50 border-b border-slate-100 overflow-hidden">
                  <LeafIllustration
                    type={disease.visualType}
                    className="w-full h-full group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="mb-2">
                      <SeverityBadge
                        level={disease.severityLevel}
                        label={disease.severity}
                      />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-green-800 transition-colors">
                      {disease.nameVi}
                    </h3>
                    <p className="text-xs text-slate-500 mb-2">{disease.nameEn}</p>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {disease.shortDesc}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center text-xs font-semibold text-green-700">
                    Xem chi tiết
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* System Architecture Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Kiến trúc hệ thống
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  React Frontend → ASP.NET Core .NET 10 API → FastAPI AI Service + Supabase
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium self-start">
                <Clock className="w-3.5 h-3.5" />
                Trạng thái AI: Đang huấn luyện & đánh giá
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center text-green-800">
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  React Frontend (Vite + TypeScript)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Giao diện tương tác trực quan, hỗ trợ tải ảnh, xem trước, điều chỉnh ngưỡng tin cậy và tra cứu thư viện bệnh trên mọi thiết bị.
                </p>
              </div>

              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center text-green-800">
                  <Server className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  ASP.NET Core .NET 10 API & Supabase
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Xử lý toàn bộ nghiệp vụ, xác thực JWT, kiểm tra tệp ảnh, lưu lịch sử trên Supabase PostgreSQL & Storage và điều phối gọi AI.
                </p>
              </div>

              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center text-green-800">
                  <Cpu className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  FastAPI AI Service (Ultralytics YOLO)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Dịch vụ suy luận độc lập đọc đường dẫn trọng số từ biến môi trường, sẵn sàng chuyển từ chế độ mô phỏng sang model thật không cần sửa frontend.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  };

  // ==========================================================================
  // RENDER: PAGE 2 - NHẬN DIỆN BỆNH (DIAGNOSE)
  // ==========================================================================
  const renderDetectPage = () => {
    const stepLabels = [
      'Kiểm tra định dạng và dung lượng tệp ảnh...',
      'Gửi ảnh tới ASP.NET Core .NET 10 API...',
      'Chạy suy luận mô phỏng trên AI Service...'
    ];

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Prominent Simulation Banner */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm leading-relaxed">
            <span className="font-semibold">
              Chế độ mô phỏng – chưa sử dụng AI thật.
            </span>{' '}
            Kết quả trả về được tạo bởi{' '}
            <code className="px-1.5 py-0.5 rounded bg-amber-100/80 text-xs font-mono">
              YOLO26m-mock-v0.1
            </code>{' '}
            để kiểm thử luồng giao diện trước khi tích hợp file trọng số chính thức.
          </div>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Nhận diện bệnh trên lá cà chua
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            Tải lên ảnh chụp rõ nét một chiếc lá cà chua hoặc chọn nhanh ảnh mẫu bên dưới để kiểm thử.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {isAnalyzing ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center">
                <RefreshCw className="w-6 h-6 text-green-700 animate-spin" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Đang xử lý ảnh nhận diện
              </h2>
              <p className="text-sm text-green-800 font-medium">
                {stepLabels[Math.max(0, analyzeStep - 1)]}
              </p>
            </div>

            <div className="max-w-md mx-auto space-y-2.5">
              {stepLabels.map((label, idx) => {
                const stepNum = idx + 1;
                const isDone = analyzeStep > stepNum;
                const isCurrent = analyzeStep === stepNum;
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-sm transition-colors ${
                      isCurrent
                        ? 'bg-green-50/70 border-green-200 text-green-900 font-medium'
                        : isDone
                        ? 'bg-slate-50 border-slate-200 text-slate-600'
                        : 'bg-white border-slate-100 text-slate-400'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0" />
                    ) : (
                      <div
                        className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                          isCurrent
                            ? 'border-green-700 border-t-transparent animate-spin'
                            : 'border-slate-300'
                        }`}
                      />
                    )}
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            {!selectedImage ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-colors ${
                  isDragging
                    ? 'border-green-600 bg-green-50/60'
                    : 'border-slate-300 bg-slate-50/50 hover:border-green-400'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-6 h-6 text-green-700" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Kéo thả ảnh lá cà chua vào đây
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Hỗ trợ định dạng JPEG, PNG, WebP. Dung lượng tối đa 5 MB.
                </p>

                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-800 hover:bg-green-900 text-white text-sm font-semibold transition-colors"
                  >
                    <FileImage className="w-4 h-4" />
                    Chọn ảnh từ thiết bị
                  </button>
                  <button
                    type="button"
                    onClick={handleCameraTrigger}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold border border-slate-300 transition-colors"
                  >
                    <Camera className="w-4 h-4" />
                    Chụp ảnh bằng camera
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  <div className="md:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/11] flex items-center justify-center">
                    {selectedImage.type === 'upload' ? (
                      <img
                        src={selectedImage.previewUrl}
                        alt="Ảnh lá cà chua đã chọn"
                        className="w-full h-full object-contain bg-slate-100"
                      />
                    ) : (
                      <LeafIllustration type={selectedImage.visualType} />
                    )}
                  </div>

                  <div className="md:col-span-6 space-y-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-800 border border-green-200 mb-2">
                        <Check className="w-3.5 h-3.5" />
                        Ảnh hợp lệ, sẵn sàng phân tích
                      </span>
                      <h3 className="text-base font-bold text-slate-900 break-all">
                        {selectedImage.fileName}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-slate-500 block">Dung lượng</span>
                        <span className="font-semibold text-slate-800">
                          {selectedImage.fileSize}
                        </span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                        <span className="text-slate-500 block">Kích thước</span>
                        <span className="font-semibold text-slate-800">
                          {selectedImage.dimensions}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Đổi ảnh
                      </button>
                      <button
                        type="button"
                        onClick={handleClearImage}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa ảnh
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={handleStartAnalysis}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-green-800 hover:bg-green-900 text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    <ScanLine className="w-4 h-4" />
                    Bắt đầu nhận diện
                  </button>
                </div>
              </div>
            )}

            {uploadError && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        )}

        {!isAnalyzing && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Chọn ảnh mẫu để thử nhanh
              </h2>
              <span className="text-xs text-slate-500">
                Bao gồm mẫu ảnh mờ kiểm thử độ tin cậy thấp
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {SAMPLE_IMAGES.map((sample) => {
                const isSelected =
                  selectedImage?.type === 'sample' &&
                  selectedImage.sampleData?.id === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`text-left rounded-xl border overflow-hidden bg-white transition-all ${
                      isSelected
                        ? 'border-green-700 ring-2 ring-green-700/20'
                        : 'border-slate-200 hover:border-green-400'
                    }`}
                  >
                    <div className="aspect-[16/11] bg-slate-50 border-b border-slate-100">
                      <LeafIllustration type={sample.visualType} />
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {sample.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {sample.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // RENDER: PAGE 3 - KẾT QUẢ NHẬN DIỆN (RESULT)
  // ==========================================================================
  const renderResultPage = () => {
    if (!predictionResult) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto text-slate-500">
            <FileImage className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Chưa có kết quả nhận diện
          </h2>
          <p className="text-sm text-slate-600">
            Vui lòng tải lên hoặc chọn một ảnh mẫu lá cà chua để bắt đầu phân tích.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('detect')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-800 hover:bg-green-900 text-white text-sm font-semibold transition-colors"
          >
            Đi tới trang nhận diện
          </button>
        </div>
      );
    }

    const { image, disease, confidence, inferenceTimeMs, topPredictions, modelVersion } =
      predictionResult;
    const confidencePercent = Math.round(confidence * 1000) / 10;
    const isLowConfidence = confidencePercent < confidenceThreshold;

    const handleFeedbackSubmit = (e) => {
      e.preventDefault();
      setFeedbackSubmitted(true);
      addToast(
        'Cảm ơn bạn đã gửi phản hồi. Dữ liệu này giúp cải thiện chất lượng đánh giá mô hình.',
        'success'
      );
    };

    const knowledgeTabs = [
      { id: 'overview', label: 'Tổng quan & Triệu chứng' },
      { id: 'causes', label: 'Nguyên nhân' },
      { id: 'treatment', label: 'Hướng xử lý & Phòng ngừa' }
    ];

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 mb-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Chế độ mô phỏng – chưa sử dụng AI thật
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Kết quả nhận diện
            </h1>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('detect')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-300 transition-colors self-start sm:self-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Nhận diện ảnh khác
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Analyzed Image Viewer with Zoom Controls + Technical Metadata */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="relative aspect-[16/11] bg-slate-50 border-b border-slate-100 flex items-center justify-center overflow-hidden">
                <div
                  className="w-full h-full flex items-center justify-center transition-transform duration-200"
                  style={{ transform: `scale(${resultZoomLevel})` }}
                >
                  {image.type === 'upload' ? (
                    <img
                      src={image.previewUrl}
                      alt="Ảnh lá cà chua đã phân tích"
                      className="w-full h-full object-contain bg-slate-100"
                    />
                  ) : (
                    <LeafIllustration type={image.visualType} />
                  )}
                </div>

                {/* Zoom In / Zoom Out / Reset Controls */}
                <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-white/95 p-1 rounded-lg border border-slate-200 shadow-sm">
                  <button
                    type="button"
                    onClick={() =>
                      setResultZoomLevel((z) => Math.min(2.5, Math.round((z + 0.25) * 100) / 100))
                    }
                    className="p-1.5 rounded text-slate-700 hover:bg-slate-100 transition-colors"
                    title="Phóng to"
                    aria-label="Phóng to ảnh"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setResultZoomLevel((z) => Math.max(1, Math.round((z - 0.25) * 100) / 100))
                    }
                    className="p-1.5 rounded text-slate-700 hover:bg-slate-100 transition-colors"
                    title="Thu nhỏ"
                    aria-label="Thu nhỏ ảnh"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultZoomLevel(1)}
                    className="px-2 py-1 rounded text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    title="Đặt lại tỉ lệ"
                  >
                    {Math.round(resultZoomLevel * 100)}%
                  </button>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between text-xs text-slate-500">
                <span className="truncate font-medium text-slate-700">
                  {image.fileName}
                </span>
                <span className="shrink-0 ml-2">{image.dimensions}</span>
              </div>
            </div>

            {/* Technical Metadata & Confidence Threshold Slider */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-green-700" />
                Thông số suy luận & Ngưỡng tin cậy
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                  <span className="text-slate-500 block">Thời gian inference</span>
                  <span className="font-semibold text-slate-900">
                    {inferenceTimeMs} ms
                  </span>
                </div>
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                  <span className="text-slate-500 block">Phiên bản model</span>
                  <span className="font-semibold text-slate-900 font-mono text-[11px]">
                    {modelVersion}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="threshold-slider" className="font-medium text-slate-700">
                    Ngưỡng tin cậy cấu hình
                  </label>
                  <span className="font-bold text-green-800 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                    {confidenceThreshold}%
                  </span>
                </div>
                <input
                  id="threshold-slider"
                  type="range"
                  min={50}
                  max={90}
                  step={5}
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                  className="w-full accent-green-700 cursor-pointer"
                />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Điều chỉnh ngưỡng để kiểm thử cảnh báo khi độ tin cậy của lượt dự đoán thấp hơn mức cho phép.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Prediction Output or Low Confidence Warning */}
          <div className="lg:col-span-7 space-y-5">
            {isLowConfidence ? (
              <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-amber-700" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-amber-950">
                      Chưa đủ cơ sở nhận diện
                    </h2>
                    <p className="mt-1 text-sm text-amber-900 leading-relaxed">
                      Độ tin cậy dự đoán đạt{' '}
                      <span className="font-bold">{confidencePercent}%</span>, thấp hơn ngưỡng cấu hình{' '}
                      <span className="font-bold">{confidenceThreshold}%</span>. Lưu ý: đây là mức độ chắc chắn của riêng bức ảnh này, không phản ánh độ chính xác tổng thể của mô hình.
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-amber-200 p-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Hướng dẫn chụp lại ảnh rõ hơn
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {[
                      'Chụp dưới ánh sáng tự nhiên đầy đủ, tránh ngược sáng hoặc bóng đổ che vết bệnh.',
                      'Đưa camera lại gần mặt lá sao cho phiến lá chiếm phần lớn khung hình.',
                      'Giữ chắc tay khi chụp để ảnh sắc nét, không bị rung mờ.',
                      'Đặt lá trên nền đơn giản, tránh lẫn nhiều lá khác hoặc đất cát phía sau.'
                    ].map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('detect')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  Chụp hoặc tải lại ảnh khác
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Kết quả dự đoán chính
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900">
                      {disease.nameVi}
                    </h2>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {disease.nameEn} • <span className="font-mono text-xs">{disease.className}</span>
                    </p>
                  </div>
                  <SeverityBadge
                    level={disease.severityLevel}
                    label={`Mức độ: ${disease.severity}`}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">
                      Độ tin cậy dự đoán
                    </span>
                    <span className="font-bold text-green-800">
                      {confidencePercent}%
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-700 rounded-full transition-all duration-700 ease-out"
                      style={{ width: `${Math.min(100, confidencePercent)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Độ tin cậy thể hiện mức độ phù hợp của ảnh đầu vào với lớp dự đoán, không đồng nghĩa với độ chính xác tổng thể của mô hình.
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Top 3 kết quả dự đoán
                  </h3>
                  <div className="space-y-2.5">
                    {topPredictions.map((item, idx) => {
                      const pct = Math.round(item.confidence * 1000) / 10;
                      return (
                        <div key={item.diseaseId} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-800">
                              {idx + 1}. {item.nameVi}{' '}
                              <span className="text-slate-400">({item.nameEn})</span>
                            </span>
                            <span className="font-semibold text-slate-700">{pct}%</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${
                                idx === 0 ? 'bg-green-700' : 'bg-slate-400'
                              }`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons & Feedback */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    addToast(
                      'Vui lòng đăng nhập để lưu kết quả vào lịch sử nhận diện cá nhân.',
                      'info'
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-800 hover:bg-green-900 text-white text-sm font-semibold transition-colors"
                >
                  <Bookmark className="w-4 h-4" />
                  Lưu kết quả (cần đăng nhập)
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('detect')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Nhận diện ảnh khác
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                {feedbackSubmitted ? (
                  <div className="flex items-center gap-2 text-sm text-green-800 bg-green-50 border border-green-200 rounded-xl p-3">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Đã ghi nhận phản hồi của bạn cho lượt nhận diện này.</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4 text-slate-400" />
                        Kết quả này có chính xác không?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setFeedbackChoice('correct')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            feedbackChoice === 'correct'
                              ? 'bg-green-50 border-green-600 text-green-800'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          Đúng
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeedbackChoice('incorrect')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            feedbackChoice === 'incorrect'
                              ? 'bg-red-50 border-red-500 text-red-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                          Chưa chính xác
                        </button>
                      </div>
                    </div>

                    {feedbackChoice && (
                      <form onSubmit={handleFeedbackSubmit} className="space-y-2.5 pt-1">
                        <textarea
                          rows={2}
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder={
                            feedbackChoice === 'incorrect'
                              ? 'Ghi chú tên bệnh thực tế hoặc tình trạng lá (không bắt buộc)...'
                              : 'Ghi chú bổ sung (không bắt buộc)...'
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-700/20 focus:border-green-700"
                        />
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                          >
                            Gửi phản hồi
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabbed Disease Information */}
        {!isLowConfidence && (
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="border-b border-slate-200 px-5 sm:px-6 pt-5">
              <h2 className="text-lg font-bold text-slate-900 mb-3">
                Thông tin bệnh học & Hướng dẫn tham khảo
              </h2>
              <div className="flex gap-1 overflow-x-auto -mb-px">
                {knowledgeTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setKnowledgeTab(tab.id)}
                    className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                      knowledgeTab === tab.id
                        ? 'border-green-700 text-green-800'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {knowledgeTab === 'overview' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-1.5">
                      Tổng quan
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {disease.description}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      Triệu chứng nhận biết
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {disease.symptoms.map((s, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-700 mt-2 shrink-0" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {knowledgeTab === 'causes' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      Nguyên nhân gây bệnh
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {disease.causes.map((c, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-2 shrink-0" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      Điều kiện thuận lợi phát sinh
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {disease.conditions.map((cond, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mt-2 shrink-0" />
                          <span>{cond}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {knowledgeTab === 'treatment' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2.5">
                      Hướng xử lý tham khảo
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {disease.treatment.map((t, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2.5">
                      Biện pháp phòng ngừa
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {disease.prevention.map((p, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <Leaf className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
                <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Nội dung kiến thức bệnh được trích xuất từ cơ sở dữ liệu hệ thống và chỉ mang tính chất tham khảo. Vui lòng tham vấn cán bộ bảo vệ thực vật địa phương trước khi sử dụng thuốc hóa học.
                </span>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  // ==========================================================================
  // RENDER: PAGE 4 - THƯ VIỆN BỆNH (DISEASE LIBRARY)
  // ==========================================================================
  const renderLibraryPage = () => {
    const categories = ['Tất cả', 'Nấm', 'Vi khuẩn', 'Virus', 'Khỏe mạnh'];

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Thư viện bệnh lá cà chua
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            Tra cứu triệu chứng, nguyên nhân, điều kiện phát sinh và biện pháp phòng ngừa các bệnh phổ biến trên lá cây cà chua.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between bg-white border border-slate-200 rounded-2xl p-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={librarySearch}
              onChange={(e) => setLibrarySearch(e.target.value)}
              placeholder="Tìm theo tên tiếng Việt hoặc tiếng Anh..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-green-700/20 focus:border-green-700"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setLibraryCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  libraryCategory === cat
                    ? 'bg-green-800 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredDiseases.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
            <p className="text-base font-bold text-slate-800">
              Không tìm thấy bệnh phù hợp
            </p>
            <p className="text-sm text-slate-500">
              Thử thay đổi từ khóa tìm kiếm hoặc chọn nhóm tác nhân khác.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDiseases.map((disease) => (
              <div
                key={disease.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-green-300 hover:shadow-sm transition-all flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-50 border-b border-slate-100">
                  <LeafIllustration type={disease.visualType} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {disease.category}
                      </span>
                      <SeverityBadge
                        level={disease.severityLevel}
                        label={disease.severity}
                      />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {disease.nameVi}
                    </h2>
                    <p className="text-xs text-slate-500 mb-2">{disease.nameEn}</p>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {disease.shortDesc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDiseaseModal(disease)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-50 hover:bg-green-50 text-green-800 text-sm font-semibold border border-slate-200 hover:border-green-200 transition-colors"
                  >
                    Xem chi tiết
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Disease Detail Modal */}
        {selectedDiseaseModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
            onClick={() => setSelectedDiseaseModal(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-xl border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedDiseaseModal.nameVi}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedDiseaseModal.nameEn} • {selectedDiseaseModal.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDiseaseModal(null)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                  aria-label="Đóng cửa sổ"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[16/9] bg-slate-50">
                  <LeafIllustration type={selectedDiseaseModal.visualType} />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {selectedDiseaseModal.description}
                </p>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    Triệu chứng nhận biết
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {selectedDiseaseModal.symptoms.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-700 mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    Nguyên nhân gây bệnh
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {selectedDiseaseModal.causes.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    Điều kiện phát triển thuận lợi
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {selectedDiseaseModal.conditions.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mt-2 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    Biện pháp phòng ngừa & Xử lý tham khảo
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {selectedDiseaseModal.prevention.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Nguồn tham khảo
                  </h3>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {selectedDiseaseModal.references.map((ref, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{ref}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // RENDER: FOOTER
  // ==========================================================================
  const renderFooter = () => (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-green-700" />
          <span className="font-semibold text-slate-800">TomatoCare AI</span>
          <span>— Đồ án tốt nghiệp đại học</span>
        </div>
        <p className="text-xs text-slate-400">
          Hệ thống nhận diện bệnh trên lá cây cà chua • Phase 2 Frontend Demo
        </p>
      </div>
    </footer>
  );

  const renderCurrentPage = () => {
    switch (activePage) {
      case 'detect':
        return renderDetectPage();
      case 'result':
        return renderResultPage();
      case 'library':
        return renderLibraryPage();
      case 'home':
      default:
        return renderHomePage();
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-slate-50 text-slate-900"
      style={{ fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif" }}
    >
      {renderHeader()}
      <main className="flex-1">{renderCurrentPage()}</main>
      {renderFooter()}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}