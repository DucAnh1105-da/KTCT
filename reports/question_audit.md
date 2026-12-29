# Báo cáo rà soát ngân hàng câu hỏi KTCT

**Phạm vi:** rà soát dữ liệu hiện có trong `src/data/questions.json`, kiểm tra cấu trúc, đáp án suy luận, tính nhất quán giữa câu hỏi – phương án – giải thích và đối chiếu các câu có đáp án nguồn với kiến thức học phần.

## 1. Kết quả thống kê hiện tại

- Tổng số câu trong ngân hàng: **957**.
- Câu đã có đáp án: **956**.
- Đáp án lấy từ nguồn quiz: **632**.
- Đáp án tự suy luận/đã biên tập theo lý thuyết: **324**.
- Câu chưa thể chốt đáp án: **1** (`PDF-CH2-080`).
- Câu còn gắn cờ cần rà soát thêm: **62** (bao gồm câu chưa có đáp án).
- Câu đã có đáp án nhưng chưa có giải thích: **632**; cần bổ sung giải thích có dẫn nguồn, không tự động suy diễn.
- Số phương án: **955 câu có 4 phương án; 2 câu có 3 phương án**.
- ID trùng: **0**.
- Nội dung câu hỏi trùng nguyên văn trong ngân hàng hiện tại: **0**.
- Lỗi HTML và đuôi tiêu đề chương phát hiện trong lần rà soát này: **đã làm sạch**.
- 20 câu trùng đã được loại trong quá trình xây dựng ngân hàng trước đó; không xóa thêm câu trong đợt này.

### Phân bố theo chương

`{"1":70,"2":161,"3":173,"4":131,"5":145,"6":134,"Chưa phân loại":143}`

### Phân bố theo nguồn đã nhập vào ngân hàng

`{"SRC-Q2":136,"SRC-Q3":148,"SRC-Q4":116,"SRC-Q5":128,"SRC-Q6":118,"SRC-PDF1":58,"SRC-PDF2":143,"SRC-PDF5":50,"SRC-PDF6":10,"SRC-PDF7":15,"SRC-PDF8":15,"SRC-PDF9":7,"SRC-PDF10":7,"SRC-PDF11":6}`

## 2. Các hiệu chỉnh đã thực hiện

Đợt này đã cập nhật **34 câu hỏi** (53 thay đổi ở trường dữ liệu/phương án/giải thích), tập trung vào các lỗi có thể xác định được:

- Sửa đáp án và giải thích sai hoặc không khớp ở các câu về tính hai mặt của lao động, giá trị thặng dư, tiền tệ, tư bản, cạnh tranh, đầu tư trực tiếp/gián tiếp và cách mạng công nghiệp.
- Viết lại một số câu có nhiều phương án đúng để chỉ còn một đáp án rõ ràng.
- Bổ sung phương án còn thiếu điều kiện lý luận.
- Sửa phương án bị trùng ở `QT-CH2-080` và `QT-CH3-083`.
- Làm sạch HTML, mã nhận diện bị dính vào câu hỏi và phần tiêu đề chương lọt vào phương án.

### Một số câu đã hiệu chỉnh đáng chú ý

| Mã câu | Nội dung hiệu chỉnh |
|---|---|
| `PDF-CH1-023` | Phân biệt cơ sở của giá trị thặng dư tương đối và siêu ngạch |
| `PDF-CH1-027` | Sửa đáp án phân chia giá trị thặng dư giữa tư bản công nghiệp và thương nghiệp thành tỷ suất lợi nhuận bình quân |
| `PDF-CH2-014` | Sửa bản chất trao đổi hàng hóa: so sánh lao động trừu tượng kết tinh trong hàng hóa |
| `PDF-CH2-020` | Sửa kết quả khi năng suất và cường độ lao động cùng tăng gấp đôi |
| `PDF-CH2-022` – `PDF-CH2-028` | Sửa các câu về bản chất tiền tệ, chức năng tiền tệ, lượng tiền lưu thông, giá cả và quy luật giá trị |
| `PDF-CH2-035`, `PDF-CH2-049`, `PDF-CH2-051` | Làm rõ điều kiện sức lao động thành hàng hóa và các phương pháp sản xuất giá trị thặng dư |
| `PDF-CH2-090` | Sửa nguyên nhân cạnh tranh và di chuyển tư bản giữa các ngành |
| `PDF-CH2-122`, `PDF-CH2-129`, `PDF-CH2-132` | Làm rõ mục tiêu thuộc địa và các phương thức độc quyền tác động đến nhà nước/sở hữu nhà nước |
| `QT-CH3-069`, `QT-CH3-102`, `QT-CH3-113`, `QT-CH3-143` | Sửa các đáp án về giá trị mới, tiền công, phân chia tư bản và mâu thuẫn lao động tư nhân – lao động xã hội |
| `QT-CH4-003`, `QT-CH4-057`, `QT-CH4-063`, `QT-CH4-064`, `QT-CH4-070` | Sửa/chuẩn hóa câu về công ty đa quốc gia, cạnh tranh độc quyền, đầu tư trực tiếp/gián tiếp và tranh giành thuộc địa |
| `QT-CH5-032`, `QT-CH5-063`, `QT-CH5-073`, `QT-CH5-114` | Sửa phân phối thu nhập, mục tiêu xã hội, thể chế kinh tế và môi trường văn hóa |
| `QT-CH6-019` | Sửa mốc mở đầu cơ giới hóa trong Cách mạng công nghiệp lần thứ nhất |

## 3. Các vấn đề chưa thể tự động kết luận

- `PDF-CH2-080`: không có phương án đơn lẻ nào đồng thời ngăn hao mòn hữu hình và hao mòn vô hình; cần giữ trạng thái chưa có đáp án hoặc sửa lại đề.
- `PDF-CH2-062`: câu hỏi về quy mô tư bản tích lũy chưa nêu đầy đủ các nhân tố; phương án hiện tại chỉ là phương án gần nhất.
- Các câu còn gắn cờ `requiresReview` cần được đối chiếu thêm với giáo trình/đề gốc, đặc biệt các câu có cách diễn đạt tuyệt đối, thuật ngữ lịch sử, hoặc phương án có thể cùng đúng.
- Hai câu có 3 phương án (`PDF-P5-032`, `QT-SRC-PDF6-0949`) cần xác nhận với bản đề gốc xem có thiếu phương án D hay không.
- Một số câu nguồn quiz không có giải thích; đáp án nguồn không đồng nghĩa với đáp án đã được giảng viên xác nhận.

## 4. Giới hạn xác minh

Các PDF gốc được tham chiếu trong metadata bằng đường dẫn máy tính cục bộ, không được lưu trong repository. Vì vậy, đợt rà soát này dựa trên nội dung đã trích xuất trong ngân hàng, kiến thức học phần và đáp án từ các quiz trực tuyến; chưa thể xác nhận từng câu PDF với ảnh/trang bản gốc. Các đáp án nguồn trực tuyến cũng cần được xem là đáp án do nguồn cung cấp, không mặc định là đáp án chính thức của giảng viên.

## 5. Kết luận

Ngân hàng đã được sửa các lỗi xác định được và cập nhật thống kê thực tế. **Không nên xem toàn bộ 956 đáp án hiện có là đã được giảng viên xác nhận**: còn 62 câu cần rà soát thêm, trong đó có câu thiếu đáp án và câu có cách đặt đề chưa đủ chặt chẽ.
