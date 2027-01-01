# Báo cáo bàn giao: Thư viện video bài giảng KTCT

## 1. Trạng thái

- Branch: `feature/video-library`
- Commit chức năng: `fa3ca22` — "Add KTCT lecture video library with progress and theory links"
- Đã merge vào `main` bằng merge commit `a58fe11` — "Merge video lecture library into main" và đã push lên `origin/main`.
- CI `Verify KTCT` và `Deploy to GitHub Pages` đều thành công cho push này.
- Trạng thái hiện tại: `main` và `origin/main` cùng `a58fe11` (trừ file working tree không liên quan bên dưới).
- Còn một thay đổi không liên quan trong working tree: `reports/question_audit.md` (modified, chưa commit). Không được đưa vào merge này.

## 2. Tóm tắt việc làm

Xây dựng thư viện video bài giảng riêng, dữ liệu thật từ playlist YouTube, có:

- 84 video playlist + 1 video bổ sung = 85 video.
- 79 video phân loại theo 6 chương, 6 video chưa phân loại (không suy đoán).
- 0 video không khả dụng tại thời điểm kiểm kê.
- Tổng thời lượng 13:46:49.
- Trình phát single-iframe, chỉ tải khi chọn video; đổi video thì iframe cũ bị gỡ.
- Lọc/chủ đề/tìm kiếm/trạng thái/sắp xếp; nhóm theo chương; danh sách "Chưa phân loại".
- Theo dõi watched/saved/last played trong localStorage, không tự đánh dấu đã xem khi mở.
- Ghi chú lý thuyết ↔ video (mặt hai), video → lý thuyết ("Ghi chú"), video → câu hỏi ôn tập (`#/bank?chapter=X`).
- Responsive desktop/tablet/mobile, dark/light, không tràn ngang.

## 3. Dữ liệu và cách xây dựng

- Nguồn: `PLIxiL2T0TdXFXjyTGv6KfYRNaGIgXpdWZ`.
- Metadata thô: `reports/video-library-snapshot.json` (85 entry: 84 playlist + 1 supplementary).
- Sinh viên dữ liệu: `python scripts/build_video_data.py` → `src/content/videos.ts`.
- `src/content/videos.ts` có header cảnh báo không sửa tay; mọi thay đổi dữ liệu đi qua snapshot + script + test.
- Phân loại chỉ dùng bằng chứng tiêu đề/metadata ("Chương X", "#X.Y", topic fallback có dokumentation); không có bằng chứng → `unclassified` kèm note.
- Video bổ sung `z8dEtOLY-uY` có `inPlaylist: false`, `playlistPosition: null`, nhãn riêng.

## 4. Giao diện và luồng học tập

- Tab "Video bài giảng" trong `Theory.tsx` thay thế iframe playlist cũ bằng thư viện + player.
- Thống kê tổng số/đã xem/chưa xem/tổng thời lượng; tiến độ theo chương.
- Thẻ video: thumbnail, duration, position, chapter, topics, channel, watched/saved, nút đánh dấu/lưu/Ghi chú.
- Player: tiêu đề, kênh, duration, chapter/topics, iframe YouTube-nocookie, mở YouTube, trước/sau, đánh dấu/lưu, đóng; gợi ý học tiếp.
- Từ ghi chú lý thuyết: danh sách "Video liên quan" và chuyển sang video.
- Từ video: "Ghi chú" quay về chương và cuộn tới danh sách ghi chú; "Làm câu hỏi ôn tập" mở Ngân hàng đúng chương.
- Không tự động sang video tiếp theo; không phát video nền; iframe chỉ được tạo khi cần.

## 5. Kiểm thử

`npm run check` — xanh:

- typecheck: không lỗi.
- test: 36 pass / 0 fail / 11 suites.
  - `src/content/videos.test.ts`: 6 test (thứ tự, trùng ID, URL/thumbnail, phân loại, phủ chương, video bổ sung tách riêng).
  - `src/lib/videoLibrary.test.ts`: 6 test (filter chapter/topic/search/watched, sort, chapter progress, group/neighbor, recommend, recent/saved).
  - `src/lib/videoProgress.test.ts`: 4 test (normalize, sanitize, toggle, reset).
  - `src/lib/storage.test.ts`: +2 test (persistence/export/import, migration cũ).
- validate: 957 câu, 0 lỗi, 3 warning cũ.
- build: thành công.

Kiểm tra trình duyệt:

| Kịch bản | Kết quả |
|---|---|
| Desktop 1440px | 4 cột filter, 2 cột progress, 3 thẻ 330px; không tràn |
| Mobile 390px | 1 cột thẻ, iframe 296×167, 3 nút player trong 296px; không tràn |
| Dark/Light | Đổi nền/chữ/thẻ đúng, player/filter đọc được |
| Chọn/đổi/đóng video | 1 iframe, src đúng, iframe cũ bị gỡ |
| Video trước/sau | Đổi đúng thứ tự playlist |
| Lọc/chủ đề/tìm kiếm/trạng thái | Đúng số kết quả; reset về 85/85 |
| Mở video | Không tự đánh dấu đã xem |
| Đánh dấu/lưu | Đổi badge/stat; tải lại vẫn giữ |
| Lý thuyết → video | Mở đúng video, tab Video, iframe đúng |
| Video → lý thuyết | Chuyển chương và cuộn tới ghi chú |
| Video → câu hỏi | `#/bank?chapter=2`, Ngân hàng chọn Chương 2 (161 câu) |

## 6. File chính

- `src/components/VideoLibrary.tsx` — UI/player/filter.
- `src/content/videos.ts`, `video-types.ts`, `videos.test.ts` — dữ liệu/types/test.
- `src/lib/videoLibrary.ts`, `videoProgress.ts` + tests.
- `src/pages/Theory.tsx`, `Bank.tsx` — tích hợp/luồng.
- `src/lib/storage.ts`, `src/types.ts`, `src/lib/format.ts` — persistence/format.
- `src/styles.css` — style responsive/dark.
- `reports/video-library-report.md` — báo cáo kiểm kê chi tiết.
- `reports/video-inventory.csv` — bảng 85 video.
- `reports/video-library-snapshot.json` — metadata thô.
- `scripts/build_video_data.py` — generator.

## 7. Cách cập nhật/đóng gói

```bash
npm run data:videos          # nếu đã đổi snapshot
npm run check                # typecheck + test + validate + build
npm run build                # tạo dist/
```

Deploy GitHub Pages bằng quy trình hiện có. Service worker: network-first cho file app, cache fallback offline; asset build có hash nên bản mới được tải lại. Nếu sửa `public/sw.js` hoặc `sw.js?v=...`, tăng version (`ktct-shell-v6` → v7, registration `?v=7`).

## 8. Rủi ro / hạn chế

- Metadata có thể thay đổi (video bị ẩn/xóa, tiêu đề đổi); cần refresh snapshot định kỳ.
- Không autoplay next theo yêu cầu; người dùng phải bấm.
- Không đo % hoàn thành từ YouTube IFrame API; chỉ watched/saved thủ công + lastPlayedAt.
- Chương 1 chưa có video trong playlist nguồn.
- Giao diện chưa có test component/DOM trong repo; đã kiểm tra thủ công bằng trình duyệt tại 1440/390px, dark/light. Nếu cần CI UI, thêm Playwright/Testing Library riêng.
- `reports/question_audit.md` có thay đổi working tree không liên quan; cần xử lý riêng.

## 9. Checklist sau merge/deploy

- [x] Review `feature/video-library`, đặc biệt `VideoLibrary.tsx` và `Theory.tsx`.
- [x] Chạy `npm run check` trên branch sạch: 36/36 test, typecheck, validate, build xanh.
- [x] Merge `feature/video-library` vào `main` bằng merge commit `a58fe11`.
- [x] Push `main` lên `origin/main`.
- [x] Chạy CI `Verify KTCT` và `Deploy to GitHub Pages`; cả hai thành công.
- [ ] Xử lý file working tree không liên quan `reports/question_audit.md` (restore hoặc commit riêng).
- [ ] Sau deploy, mở site và kiểm tra tab Video, chọn video, tải lại, dark mode, mobile.