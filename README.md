# Ôn tập KTCT — web app React + TypeScript + Vite

🌐 **Mở website:** https://ducanh1105-da.github.io/KTCT/

> Nếu link chưa hoạt động sau lần triển khai đầu tiên, vào **Settings → Pages** và chọn **GitHub Actions** tại mục Build and deployment. Sau đó kiểm tra tab **Actions** để xem trạng thái deploy.

Website ôn tập cá nhân cho môn **Kinh tế chính trị Mác – Lênin**, dùng ngân hàng 957 câu trích từ 11 PDF `CK KTCT 1–11` và 5 bộ quiz online (Wayground/Quizizz). Không cần backend: dữ liệu nằm trong JSON, tiến độ lưu trong `localStorage`.

## Tính năng

- **Dashboard**: 957 câu, 5 chuyên đề, tiến độ theo chương, câu cần ôn, câu sai.
- **Lý thuyết**: 5 chuyên đề từ PDF 3, tìm kiếm, câu hỏi liên quan.
- **Ngân hàng câu hỏi**: tìm theo ID/nội dung/mã nguồn, lọc chương/dạng/mức độ/trạng thái đáp án, xem đáp án và giải thích.
- **Luyện tập**: chọn chương/dạng/mức độ/số lượng, trộn câu và phương án, phản hồi ngay hoặc cuối bài.
- **Ôn tập theo lịch**: chọn các câu đến hạn/chưa ôn theo SM-2 rút gọn, tối đa 20 câu/bài.
- **Thi thử**: 20 câu, đồng hồ 20 phút, nộp bài, chấm tự động, xem câu sai/chưa trả lời.
- **Câu hỏi sai**: lưu lượt sai, luyện tập, đánh dấu đã nắm vững.
- **Thống kê**: theo chương, lượt làm gần đây, xuất/nhập JSON, đặt lại tiến độ.
- **Nguồn**: 17 nguồn, ghi rõ số câu thu được, trạng thái và giới hạn.
- Dark mode, responsive, hash routing (`#/bank?q=...`), chạy trên host tĩnh. Với `file://`, Chrome có thể chặn ES module; nên mở bằng server HTTP hoặc host tĩnh.

## Yêu cầu

- Node.js 20+ (đã thử với Node v26.13.0), npm 11+.
- Python 3.10+ cho script tái dựng dữ liệu (cần `pypdf` nếu muốn trích xuất lại PDF; dữ liệu đã có sẵn trong `_extracted`).

## Cài đặt và chạy

```bash
npm install
npm run dev
```

Mở `http://localhost:5173/`.

## Build production

```bash
npm run build
```

Script chạy `tsc --noEmit` rồi esbuild bundle vào `dist/`. Tải toàn bộ `dist` lên host tĩnh (GitHub Pages, Netlify, S3, IIS...). Có thể chạy:

```bash
python3 -m http.server 4173 --directory dist
```

> Lưu ý: trong môi trường này `vite build` bị chặn bởi Application Control khi load file native `.node` của rollup. Dự án dùng esbuild cho build production để tránh phụ thuộc native đó. Nếu môi trường cho phép, có thể đổi `build` trong `package.json` về `vite build`.

## Kiểm thử

```bash
npm run check
```

`npm run check` chạy: typecheck → unit test → validator dữ liệu → build production.

Chi tiết kết quả: `reports/test_report.md`.

## Dữ liệu và cập nhật

- Nguồn gốc: `C:\Users\admin\Downloads\CK KTCT 1.pdf` … `CK KTCT 11.pdf`, `_extracted/KTCT/*.txt`, các JSON quiz trong `_extracted/Q2..Q6`.
- Script dựng dữ liệu: `python3 scripts/build_data.py`.
- Script đọc 5 JSON quiz và text PDF đã trích xuất, phân tích câu/phương án/đáp án, loại trùng, ghi `src/data/questions.json`, `theory.json`, `sources.json` và báo cáo.
- Trước mỗi lần ghi `questions.json`, script sao lưu bản cũ vào `data/backups/questions-YYYYMMDD-HHMMSS.json`.
- Các câu thiếu đáp án nguồn đã được tự giải và gắn `answerStatus: suy_luyen`, `verified: false`; giao diện phân biệt rõ đáp án suy luận với đáp án gốc. Ba câu trắc nghiệm còn lại có lỗi/thiếu phương án nên được giữ `answer: null`, `requiresReview: true`; **không ép chọn đáp án sai**.
- Muốn thêm nguồn mới: thêm file/text vào `_extracted`, cập nhật `sources` trong `build_data.py` (hoặc bổ sung nguồn), chạy lại `python3 scripts/build_data.py`, rồi `npm run check`.
- Muốn xem báo cáo: `reports/source_inventory.md`, `reports/question_audit.md`, `reports/test_report.md`, `reports/project_report.md`.

Validator:

```bash
npm run validate
```

## Sao lưu và khôi phục tiến độ

Trang **Thống kê → Dữ liệu người dùng**:

- **Xuất sao lưu (JSON)**: tải file gồm lịch sử làm bài, thẻ ôn tập SM-2 và câu đã nắm vững.
- **Nhập dữ liệu**: chọn file JSON để thay thế tiến độ hiện tại.
- **Đặt lại tiến độ**: xoá lịch sử và thẻ ôn tập (cần xác nhận).

Sao lưu nên làm trước khi đổi dữ liệu ngân hàng hoặc khi chuyển máy.

## Cấu trúc dự án

```
src/
  components/   Layout, ui (Card, PageHeader, StatCard, Badge...)
  pages/        Dashboard, Theory, Bank, Practice, Exam, Wrong, Stats, Sources, NotFound
  lib/          scoring, session, spaced (SM-2 rút gọn), storage, stats, format
  data/         questions.json, theory.json, sources.json
  types.ts
scripts/
  build_data.py     dựng dữ liệu từ nguồn
  validate_data.mjs  kiểm tra chất lượng dữ liệu
  build.mjs        build production bằng esbuild
data/backups/       sao lưu tự động trước mỗi lần dựng dữ liệu
reports/            báo cáo nguồn, kết toán, kiểm thử, dự án
```

## Kiến trúc và lựa chọn kỹ thuật

- React 18 + TypeScript + Vite, hash routing tự viết (không cần react-router), `base: "./"` để chạy static.
- `node:test` + `tsx` cho unit test, không cần jsdom/vitest.
- Dữ liệu JSON build sẵn; app không gọi API.
- Báo cáo kiểm toán hiện tại ghi nhận 957 câu: 632 đáp án lấy từ quiz nguồn, 324 đáp án tự suy luận/biên tập và 1 câu chưa thể chốt đáp án. Có 62 câu còn gắn cờ cần rà soát; đáp án từ quiz nguồn không mặc nhiên là đáp án chính thức của giảng viên. PDF 4 (log Google Forms) không đưa vào ngân hàng vì không có đáp án và trùng nội dung.
- 979/980 câu trắc nghiệm hiện có đáp án để luyện tập (663 đáp án nguồn + 316 đáp án suy luận); 1 câu còn thiếu đáp án được đánh dấu cần rà soát. 5 câu tự luận có lời giải tham khảo.
- 149 câu "Chưa phân loại" do tiêu đề chương bị thiếu khi trích xuất; vẫn lọc/filter được.
- 20 trùng lặp được loại tự động; các cặp gần giống nhưng khác yêu cầu vẫn được giữ.

## Triển khai

- **GitHub Pages:** workflow `.github/workflows/deploy-pages.yml` tự chạy khi push lên `main` hoặc chạy thủ công từ tab Actions. Website: https://ducanh1105-da.github.io/KTCT/
- Lần đầu, nếu GitHub yêu cầu cấu hình Pages, vào **Settings → Pages → Build and deployment → Source → GitHub Actions**.
- **Netlify/Vercel:** build command `npm run build`, publish directory `dist`.
- **IIS:** bật MIME cho `.js`, `.css`; hash routing không cần URL rewrite.

## Ghi chú về dữ liệu

- Tổng theo báo cáo kiểm toán hiện tại: 957 câu; 956 câu có đáp án (632 từ quiz nguồn + 324 tự suy luận/biên tập), 1 câu chưa thể chốt; 62 câu cần rà soát thêm.
- Theo chương (báo cáo kiểm toán): 1:70, 2:161, 3:173, 4:131, 5:145, 6:134, Chưa phân loại:143.
- Build đã loại 20 trùng lặp; ngân hàng cuối không còn trùng theo nội dung.
- PDF 4 không đưa vào ngân hàng: là log phản hồi Google Forms, không có đáp án, nội dung trùng.
