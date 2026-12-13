# Báo cáo kiểm thử — Ôn tập KTCT

- Thời điểm: 13/12/2026
- Môi trường: Windows 11, Node.js v26.13.0, npm 11.20.0, Python 3.14.9
- Dự án: `C:\Users\admin\Downloads\quiz-study-platform`

## 1. Kiểm thử tự động

Lệnh: `npm run check` (gồm typecheck, unit test, validator, build).

| Kiểm tra | Kết quả |
|---|---|
| TypeScript typecheck (`tsc --noEmit`) | Pass, 0 lỗi |
| Unit test `node:test` | 10/10 pass, 3 suites |
| Validator dữ liệu | 985 câu, 0 lỗi, 0 cảnh báo |
| Build production | Pass, tạo `dist/assets/app.js` và `app.css` |

Chi tiết test:

- `scoring.test.ts` (3): xác định đúng/sai/chưa trả lời; chỉ chấm câu có đáp án; tự nhật ký attempt và tóm tắt.
- `session.test.ts` (3): lọc chương và chỉ câu có đáp án; giới hạn số câu/trộn phương án mà giữ đúng đáp án; tự luận không có phương án.
- `spaced.test.ts` (4): lần đầu đúng 1 ngày; lần hai đúng 3 ngày; sai reset và đến hạn ngay; tự luận/không có đáp án không đổi lịch.

Kết quả `npm test`:

```text
ℹ tests 10
ℹ suites 3
ℹ pass 10
ℹ fail 0
```

## 2. Kiểm thử dữ liệu

`node scripts/validate_data.mjs`:

```text
total: 985
withOptions: 980
withAnswer: 982
errors: 0
warnings: 0
```

- 980 câu trắc nghiệm một đáp án, 5 câu tự luận.
- 982 câu có đáp án hoặc lời giải (977 trắc nghiệm + 5 tự luận) (663 trắc nghiệm + 5 tự luận có lời giải).
- 314 câu trắc nghiệm được tự giải và gắn `answerStatus: suy_luyen`; 3 câu trắc nghiệm còn lại được giữ `answer: null` kèm lý do cần sửa câu/phương án.
- Theo chương: 1:71, 2:162, 3:191, 4:132, 5:145, 6:135, Chưa phân loại:149.
- Build đã loại 20 câu trùng; ngân hàng cuối không còn trùng theo nội dung.

## 3. Kiểm thử giao diện thủ công

Tất cả kiểm tra trên `http://127.0.0.1:4173/` (mô phỏng mobile 390px và desktop).

| Kịch bản | Kết quả |
|---|---|
| Dashboard | Hiển thị 985 câu, 5 câu tự luận, 2 lượt làm, 39 câu cần ôn, tiến độ theo chương |
| Ngân hàng | 985 câu, 50 trang (20 câu/trang); tìm "tiền" ra 44 câu; lọc Chương 2 + "tiền" ra 19 câu |
| Lý thuyết | 5 chuyên đề, có nội dung và câu hỏi liên quan |
| Luyện tập | Tạo bài 20 câu, chọn đáp án, xem phản hồi, nộp bài, xem câu sai |
| Ôn tập theo lịch | Hiển thị 17 câu đến hạn/chưa ôn; bắt đầu bài 17 câu; nộp và lưu lịch |
| Thi thử | Bài 20 câu, đồng hồ 19:46, nộp bài, kết quả 1/1 câu đã trả lời đúng, 19 câu chưa trả lời |
| Câu hỏi sai | Hiển thị câu sai, lượt sai, nút "Đã nắm vững" |
| Thống kê | Hiển thị 668 câu có đáp án/giải quyết, tiến độ theo chương, xuất/nhập/đặt lại dữ liệu |
| Nguồn | 17 nguồn, gồm 11 PDF, 5 quiz online, PDF4 không đưa vào ngân hàng và PDF danh sách link |
| Mobile 390px | Không bị tràn ngang (`scrollWidth = innerWidth = 390`) |

## 4. Lưu ý giới hạn

- 314 câu có đáp án suy luận, được đánh dấu riêng và cảnh báo chưa xác minh từ nguồn; 3 câu lỗi/thiếu phương án không được chấm tự động.
- PDF `CK KTCT 4.pdf` là log phản hồi Google Forms, không có đáp án và nội dung trùng; không đưa vào ngân hàng.
- 149 câu "Chưa phân loại" là do tiêu đề chương bị thiếu khi trích xuất PDF; vẫn nằm trong ngân hàng và lọc được.
- 20 trùng lặp được loại theo thuật toán của `build_data.py`; các cặp gần giống nhưng khác yêu cầu vẫn được giữ.
- `vite build` bị chặn bởi chính sách Application Control của môi trường khi load file native `.node` của rollup; `npm run build` dùng `tsc` + esbuild để tránh phụ thuộc native này. `npm run dev` vẫn dùng Vite dev server.
