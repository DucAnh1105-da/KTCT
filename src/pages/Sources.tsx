import { Card, PageHeader, Badge } from "../components/ui";
import { useStore } from "../context";
import { hasAnswer } from "../lib/stats";

export default function Sources() {
  const { sources, questions } = useStore();
  const answered = questions.filter(hasAnswer).length;
  const needsReview = questions.filter((q) => q.requiresReview).length;
  const quizSources = sources.filter((s) => s.type === "Quiz online");
  const pdfSources = sources.filter((s) => s.type.startsWith("PDF"));

  return (
    <div>
      <PageHeader
        eyebrow="Quản lý nguồn"
        title="Danh mục nguồn học liệu"
        subtitle="Tổng hợp 11 PDF CK KTCT, 5 bộ quiz online và tệp danh sách link. Mỗi nguồn ghi rõ số câu, trạng thái và giới hạn trích xuất."
      />

      <div className="stat-grid">
        <Card className="stat-card">
          <div className="stat-label">Nguồn đã khảo sát</div>
          <div className="stat-value">{sources.length}</div>
          <div className="stat-hint">{pdfSources.length} PDF · {quizSources.length} quiz online</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Câu hợp lệ trong ngân hàng</div>
          <div className="stat-value">{questions.length.toLocaleString("vi-VN")}</div>
          <div className="stat-hint">Đã loại 20 câu trùng lặp chính xác</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Có đáp án</div>
          <div className="stat-value">{answered.toLocaleString("vi-VN")}</div>
          <div className="stat-hint">{needsReview.toLocaleString("vi-VN")} câu cần kiểm tra</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-label">Từ PDF</div>
          <div className="stat-value">{pdfSources.reduce((s, x) => s + x.questions, 0)}</div>
          <div className="stat-hint">Chưa có đáp án trong hầu hết PDF</div>
        </Card>
      </div>

      <Card>
        <div className="card-head"><h2>Ngưỡng nguồn và trích xuất</h2></div>
        <div className="source-notes">
          <p><strong>Quiz online:</strong> truy cập trang công khai của từng chương, đọc dữ liệu câu hỏi/phương án/đáp án trong nội dung trang. Không qua đăng nhập, CAPTCHA hoặc đoán mã. Phần lớn câu không có giải thích.</p>
          <p><strong>PDF:</strong> trích xuất văn bản bằng pypdf; câu được nhận dạng theo mẫu “Câu N:”, “1.” hoặc “Câu hỏi N”. Đáp án chỉ được dùng khi nguồn thực sự có đáp án; không tự sinh đáp án.</p>
          <p><strong>CK KTCT 4.pdf:</strong> là log phản hồi Google Forms (19 bản ghi), không có đáp án và nội dung trùng với bộ khác, nên không đưa vào ngân hàng.</p>
          <p><strong>Trùng lặp:</strong> 20 câu trùng nội dung được loại; nguồn gốc vẫn được ghi trong báo cáo. Câu gần giống nhưng khác yêu cầu được giữ riêng.</p>
        </div>
      </Card>

      <Card>
        <div className="card-head"><h2>Bảng nguồn</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>ID</th><th>Tên nguồn</th><th>Loại</th><th>Số câu (nguồn)</th><th>Trạng thái</th><th>Ghi chú</th></tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.name}</td>
                  <td>{s.type}</td>
                  <td>{s.questions}</td>
                  <td><Badge tone={s.status.includes("Không") ? "warn" : s.status.includes("khảo sát") ? "info" : "good"}>{s.status}</Badge></td>
                  <td className="notes-cell">{s.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
