# Báo cáo kiểm thử — Ôn tập KTCT

**Ngày cập nhật:** 29/12/2026  
**Repository:** https://github.com/DucAnh1105-da/KTCT  
**Commit được kiểm tra:** `06d097ad8acedab098bd84035feb340984bd3ad4`

## 1. Kiểm thử tự động trên GitHub Actions

Workflow **Verify KTCT** chạy `npm ci` và `npm run check`.

| Hạng mục | Kết quả |
|---|---|
| TypeScript typecheck | PASS |
| Unit tests | 18/18 PASS, 0 FAIL |
| Data validator | 957 câu, 0 lỗi, 3 cảnh báo |
| Production build (esbuild) | PASS |
| Toàn bộ workflow | **SUCCESS** |

## 2. Tình trạng dữ liệu hiện tại

Theo `src/data/questions.json` và `reports/question_audit.md`:

- Tổng số câu: **957**; tất cả là câu trắc nghiệm một đáp án.
- Có đáp án: **956**; chưa thể chốt đáp án: **1**.
- Đáp án lấy từ quiz nguồn: **632**.
- Đáp án tự suy luận/biên tập: **324**.
- Câu gắn cờ cần rà soát: **62**.
- Câu chưa phân loại chương: **143**.
- Câu có đáp án nhưng chưa có giải thích: **632**.

Đáp án do quiz trực tuyến cung cấp không mặc nhiên là đáp án chính thức của giảng viên. Các đáp án tự suy luận vẫn phải được phân biệt và đối chiếu giáo trình. Không tự động sinh giải thích khi chưa có căn cứ.

## 3. Các cải tiến đã được kiểm thử

- Bổ sung bản sao lưu tiến độ tốt gần nhất trong `localStorage`.
- Khi dữ liệu chính bị hỏng, ứng dụng thử phục hồi từ bản sao lưu thay vì khởi tạo trạng thái rỗng ngay.
- Bổ sung unit test cho tình huống JSON lưu trữ bị hỏng.
- Validator thống kê riêng số câu có đáp án nhưng thiếu giải thích.
- Đồng bộ số liệu README và báo cáo theo ngân hàng hiện tại.
- Thêm GitHub Actions để tự chạy typecheck, unit test, validator và production build khi push/PR.

## 4. Giới hạn xác minh

- CI xác nhận kiểm thử mã nguồn, dữ liệu và build; chưa thay thế việc đối chiếu học thuật từng câu với bản PDF/đáp án giảng viên.
- 632 câu thiếu giải thích, 62 câu cần rà soát và 143 câu chưa phân loại là các hạng mục còn tồn tại, không được xem là đã xử lý.
- Workflow kiểm tra không đồng nghĩa website GitHub Pages đã hoàn tất triển khai. Cần kiểm tra trạng thái workflow deploy riêng.
- Chưa thực hiện lại toàn bộ kiểm thử giao diện thủ công sau các thay đổi lần này.
