import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { interpretation, scopeSummary } from "../features/model/officialModel";

const textLink = "font-semibold text-forest underline";

function InformationPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <div className="workbench space-y-6 py-8 sm:py-10">
    <header><h1 className="page-title">{title}</h1><p className="mt-2 leading-7 text-secondary">{intro}</p></header>
    {children}
  </div>;
}

function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="panel space-y-3 p-4 sm:p-6">
    <h2 className="section-title">{title}</h2>
    <div className="space-y-2 text-sm leading-6 text-secondary">{children}</div>
  </section>;
}

const questions = [
  ["Làm sao để tải hoặc chụp ảnh?", <>Mở <Link className={textLink} to="/nhan-dien">Nhận diện bệnh</Link>, chọn ảnh JPEG, PNG hoặc WebP, kéo thả ảnh, hoặc chọn Chụp ảnh trên điện thoại. Chụp rõ một lá cà chua ở giữa khung, dưới ánh sáng đều. Xem trước và chọn Bắt đầu nhận diện.</>],
  ["Đọc bounding box và confidence như thế nào?", <>Chọn một vùng để làm nổi bật khung và xem lớp, điểm cùng kiến thức liên quan. {interpretation.confidence} {interpretation.box}</>],
  ["Mô hình hỗ trợ những lớp nào? Có nhận diện cây khác không?", <>Mô hình hỗ trợ {scopeSummary} trên lá cà chua. Hãy dùng ảnh đúng chủ thể và xem <Link className={textLink} to="/ve-mo-hinh">danh sách chính thức</Link> để đối chiếu.</>],
  ["Vì sao không phát hiện gì? Kết quả này khác lá khỏe ra sao?", <>{interpretation.empty} {interpretation.healthy}</>],
  ["Khách và người đăng nhập khác nhau thế nào?", <>Khách có thể nhận diện, xem kết quả, tải PDF và JPEG nếu có ảnh. Đăng nhập để chủ động lưu ảnh và kết quả, truy cập lịch sử, tải CSV và gửi phản hồi.</>],
  ["Lưu, xuất và gửi phản hồi ở đâu?", <>Chọn lưu trên trang kết quả để đưa báo cáo vào lịch sử. Mục Tải kết quả cung cấp PDF và ảnh JPEG. CSV nằm trong trang Lịch sử và dùng bộ lọc hiện tại. Phần phản hồi xuất hiện trong báo cáo và được gửi sau khi có kết quả đã lưu.</>],
  ["Khi nào nên hỏi chuyên gia?", <>Khi dấu hiệu lan rộng, lặp lại trên nhiều cây, hoặc bạn cần quyết định xử lý, hãy dùng kết quả và ảnh để trao đổi với cán bộ nông nghiệp.</>],
] as const;

export function GuidePage() {
  return <InformationPage title="Hướng dẫn sử dụng" intro="Từ ảnh lá cà chua đến kết quả có thể đọc, lưu và đối chiếu.">
    <section className="space-y-2" aria-label="Câu hỏi thường gặp">
      {questions.map(([question, answer]) => <details key={question} className="panel px-4 sm:px-5">
        <summary className="cursor-pointer rounded-lg py-3.5 font-semibold text-ink">{question}</summary>
        <p className="pb-4 text-sm leading-6 text-secondary">{answer}</p>
      </details>)}
    </section>
  </InformationPage>;
}

export function AboutPage() {
  return <InformationPage title="Giới thiệu TomatoCare AI" intro="Đồ án nghiên cứu ứng dụng thị giác máy tính để hỗ trợ quan sát dấu hiệu trên lá cà chua.">
    <InfoSection title="Mục đích và đối tượng sử dụng">
      <p>Dự án phục vụ người trồng cà chua, người học và người thực hành nông nghiệp cần quan sát ảnh lá và tra cứu dấu hiệu. Kết quả được trình bày theo từng vùng để người dùng có thể đối chiếu với kiến thức có nguồn.</p>
      <p>Phạm vi gồm các lớp đã nghiên cứu trên lá cà chua. Xem <Link className={textLink} to="/ve-mo-hinh">mô hình và giới hạn</Link> trước khi diễn giải kết quả.</p>
    </InfoSection>
    <InfoSection title="Công nghệ chính">
      <p>Giao diện dùng React và TypeScript. ASP.NET Core kiểm tra ảnh và chạy YOLO26-M ONNX FP32 trên CPU. Supabase cung cấp xác thực, PostgreSQL và Storage riêng tư cho kết quả được lưu.</p>
    </InfoSection>
  </InformationPage>;
}

export function PrivacyPage() {
  return <InformationPage title="Quyền riêng tư" intro="Cách TomatoCare AI xử lý ảnh, báo cáo và phản hồi trong phiên bản đồ án.">
    <InfoSection title="Ảnh và tài khoản">
      <p>Ảnh nhận diện của khách được xử lý tạm thời. Hệ thống chỉ lưu ảnh và kết quả khi bạn đăng nhập và chủ động chọn lưu.</p>
      <p>Supabase Auth quản lý đăng nhập. Ảnh đã lưu nằm trong Storage riêng tư. Hệ thống chỉ cấp liên kết tải ảnh có chữ ký cho chủ sở hữu. Liên kết có thời hạn 120 giây.</p>
    </InfoSection>
    <InfoSection title="Xóa ảnh và kết quả">
      <p>Bạn có thể xóa kết quả của mình trong Lịch sử. Khi xóa thành công, ảnh bị xóa tại nguồn và API dừng cấp liên kết mới. CDN có thể tiếp tục phục vụ bản đã lưu đệm của liên kết tải cũ trong một khoảng thời gian.</p>
    </InfoSection>
    <InfoSection title="Phản hồi">
      <p>Phản hồi gắn với kết quả đã lưu và hỗ trợ rà soát chất lượng. Hệ thống không tự động dùng phản hồi để huấn luyện lại mô hình.</p>
    </InfoSection>
  </InformationPage>;
}
