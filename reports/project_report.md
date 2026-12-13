# Báo cáo dự án — Ôn tập Kinh tế chính trị Mác – Lênin

## 1. Mục tiêu

Xây dựng website ôn tập offline/cá nhân cho môn KTCT, dùng 11 PDF "CK KTCT 1–11" và 5 bộ quiz online (Wayground/Quizizz), gồm:

- Ngân hàng câu hỏi có chương, dạng câu hỏi, mức độ, nguồn, đáp án/giải thích khi có.
- Trang lý thuyết 5 chuyên đề lấy từ PDF 3.
- Luyện tập chọn lọc, trộn câu/phương án, phản hồi ngay hoặc cuối bài.
- Thi thử có đồng hồ, nộp bài, chấm tự động và xem câu sai/chưa trả lời.
- Ngân hàng câu sai, luyện tập câu sai, đánh dấu đã nắm vững.
- Ôn tập theo lịch SM-2 rút gọn, đếm câu đến hạn.
- Thống kê theo chương, xuất/nhập sao lưu, đặt lại tiến độ.

## 2. Nguồn dữ liệu đã xử lý

| Nguồn | Loại | Số câu thu được | Trạng thái |
|---|---|---:|---|
| SRC-Q2 — Chương 2 (Wayground) | Quiz online | 140 | Đã trích xuất, có đáp án |
| SRC-Q3 — Chương 3 (Quizizz) | Quiz online | 177 | Đã trích xuất, có đáp án |
| SRC-Q4 — Chương 4 (Quizizz) | Quiz online | 116 | Đã trích xuất, có đáp án |
| SRC-Q5 — Chương 5 (Quizizz) | Quiz online | 129 | Đã trích xuất, có đáp án |
| SRC-Q6 — Chương 6 (Quizizz) | Quiz online | 118 | Đã trích xuất, có đáp án |
| SRC-PDF1 — CK KTCT 1.pdf | PDF | 60 | Đã trích xuất, chưa có đáp án |
| SRC-PDF2 — CK KTCT 2.pdf | PDF | 150 | Đã trích xuất, chưa có đáp án |
| SRC-PDF3 — CK KTCT 3.pdf | PDF | 5 | 5 câu tự luận có lời giải |
| SRC-PDF5 — CK KTCT 5.pdf | PDF | 50 | Đã trích xuất, 12 câu có giải thích |
| SRC-PDF6 — CK KTCT 6.pdf | PDF | 10 | Đã trích xuất, có giải thích "Mở Rộng" |
| SRC-PDF7 — CK KTCT 7.pdf | PDF | 15 | Đã trích xuất, có giải thích |
| SRC-PDF8 — CK KTCT 8.pdf | PDF | 15 | Đã trích xuất, có giải thích |
| SRC-PDF9 — CK KTCT 9.pdf | PDF | 7 | Đã trích xuất, có giải thích |
| SRC-PDF10 — CK KTCT 10.pdf | PDF | 7 | Đã trích xuất, có giải thích |
| SRC-PDF11 — CK KTCT 11.pdf | PDF | 6 | Đã trích xuất, có giải thích |
| SRC-PDF4 — CK KTCT 4.pdf | PDF log Google Forms | 0 | Không đưa vào ngân hàng: log phản hồi, không có đáp án, trùng nội dung |
| SRC-LINK — Quiz ôn tập KTCT Cuối kì.pdf | PDF danh sách link | 0 | Đã khảo sát, đã tải qua 5 link quiz |

Tổng số câu trong ngân hàng sau xử lý: **985** (980 trắc nghiệm + 5 tự luận). Build đã loại **20** câu trùng.

Lưu ý: số câu trong bảng nguồn là số câu thu được trước khi loại trùng/áp dụng điều kiện; ngân hàng cuối là 985. Vì vậy tổng các dòng có thể lớn hơn 985.

## 3. Cấu trúc dự án

```
quiz-study-platform/
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  src/
    main.tsx
    App.tsx
    types.ts
    styles.css
    components/
      Layout.tsx
      ui.tsx
    pages/
      Dashboard.tsx
      Theory.tsx
      Bank.tsx
      Practice.tsx
      Exam.tsx
      Wrong.tsx
      Stats.tsx
      Sources.tsx
      NotFound.tsx
    lib/
      scoring.ts
      session.ts
      spaced.ts
      storage.ts
      stats.ts
      format.ts
    data/
      questions.json
      theory.json
      sources.json
  scripts/
    build_data.py
    validate_data.mjs
    build.mjs
  data/backups/
  reports/
    source_inventory.md
    question_audit.md
    test_report.md
    project_report.md
```

## 4. Luồng xây dựng dữ liệu

1. Trích xuất PDF bằng `pypdf` vào `_extracted/KTCT/CK_KTCT_1..11.txt`.
2. `scripts/build_data.py` đọc 5 JSON quiz đã tải và 11 text PDF, phân tích câu/phương án/đáp án, chuẩn hóa HTML entities, gắn ID `PDF-CHx-###` hoặc `QT-...`.
3. Loại trùng theo thao tác tương tự (so khớp chính/ga nhau), giữ câu khác nhau cùng chủ đề.
4. Câu không có đáp án trong nguồn được để `answer: null` và `requiresReview: true`; không bịa đáp án.
5. Ghi `src/data/questions.json`, `theory.json`, `sources.json`, `reports/source_inventory.md`, `reports/question_audit.md`.
6. Trước mỗi lần ghi `questions.json`, script sao lưu bản cũ vào `data/backups/questions-YYYYMMDD-HHMMSS.json`.
7. `scripts/validate_data.mjs` kiểm tra ID duy nhất, phạm vi đáp án, số phương án, nguồn, tự luận, trùng nội dung; ghi `reports/question_audit.md`.

Câu lệnh:

```bash
python3 scripts/build_data.py
npm run validate
npm run check
```

`npm run check` = typecheck + unit test + validate + build.

## 5. Kiểm thử và kết quả

- `npm run check`: pass đầy đủ.
- TypeScript: 0 lỗi.
- Unit test: 10/10 pass (scoring 3, session 3, spaced 4).
- Validator: 985 câu, 980 có phương án, 982 câu có đáp án hoặc lời giải (977 trắc nghiệm + 5 tự luận), 0 lỗi dữ liệu theo validator.
- Build: `dist/assets/app.js` ~1.2 MB, `app.css` ~16.4 KB.
- Thử nghiệm giao diện: Dashboard, Ngân hàng (tìm 44 kết quả với "tiền", lọc Chương 2 ra 19), Lý thuyết, Luyện tập 20 câu, Ôn tập lịch 17 câu, Thi thử 20 câu có đồng hồ, Câu hỏi sai, Thống kê, Nguồn, mobile 390px không tràn ngang.

Chi tiết: `reports/test_report.md`.

## 6. Tính năng đã hoàn thành

- Dashboard tổng quan, tiến độ theo chương, câu cần ôn, câu sai.
- Lý thuyết 5 chuyên đề, tìm kiếm, câu hỏi liên quan.
- Ngân hàng 985 câu, tìm theo ID/nội dung/mã nguồn, lọc chương/dạng/mức độ/trạng thái đáp án, xem đáp án và giải thích.
- Luyện tập chọn chương/dạng/mức độ/số lượng, trộn câu và phương án, phản hồi ngay hoặc cuối bài.
- Thi thử 20 câu, đồng hồ 20 phút, nộp bài, kết quả và danh sách sai/chưa trả lời.
- Ngân hàng câu sai, lượt sai, luyện tập câu sai, đánh dấu đã nắm vững.
- Ôn tập theo lịch: hiển thị câu đến hạn/chưa ôn, bắt đầu tối đa 20 câu, cập nhật SM-2 sau mỗi câu.
- Thống kê theo chương/lượt làm, xuất/nhập JSON, đặt lại tiến độ.
- Dark mode, responsive, hash routing để chạy từ `file://` hoặc hosting tĩnh.

## 7. Hạn chế / việc cần người dùng xem xét

- 314 câu trắc nghiệm đã được tự giải, có giải thích và gắn `answerStatus: suy_luyen`, `verified: false`; 3 câu còn lại có phương án sai/thiếu nên để trống đáp án và nêu lý do trong `question_audit.md`.
- PDF 4 không đưa vào ngân hàng vì là log phản hồi form, không có đáp án và trùng nội dung.
- 149 câu "Chưa phân loại" do tiêu đề chương bị thiếu khi trích xuất; nên rà soát thủ công nếu cần gán chương chính xác.
- 20 trùng lặp được loại tự động; các cặp gần giống nhưng khác yêu cầu vẫn được giữ. Rà soát thủ công nên được thực hiện nếu cần độ chính xác tuyệt đối.
- Ứng dụng dùng `localStorage`; mỗi trình duyệt/thiết bị có tiến độ riêng. Dùng "Xuất sao lưu" để chuyển dữ liệu.
- `vite build` bị chặn bởi Application Control khi load file native của rollup; dự án dùng esbuild cho build production. Nếu môi trường cho phép, có thể đổi `build` trở lại `vite build`.

## 8. Chạy và triển khai

Development:

```bash
npm install
npm run dev
```

Production:

```bash
npm run build
# tải thư mục dist lên bất kỳ host tĩnh nào (GitHub Pages, Netlify, S3, IIS...)
```

Hoặc chạy tĩnh:

```bash
python3 -m http.server 4173 --directory dist
```

Không cần backend; dữ liệu nằm trong `src/data/*.json`, tiến độ trong `localStorage`.

## 9. Bàn giao

- Website chạy được: Dashboard, Lý thuyết, Ngân hàng, Luyện tập, Thi thử, Câu hỏi sai, Thống kê, Nguồn.
- Source code đầy đủ, script tái dựng dữ liệu, validator, unit test.
- Ngân hàng 985 câu, 5 chuyên đề lý thuyết, 17 nguồn.
- Báo cáo trùng lặp/chất lượng: `reports/question_audit.md`, `reports/source_inventory.md`.
- Báo cáo kiểm thử: `reports/test_report.md`.
- README: `README.md`.
