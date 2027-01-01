# Báo cáo kiểm kê thư viện video bài giảng KTCT

- Nguồn playlist: [KINH TẾ CHÍNH TRỊ MÁC LÊNIN](https://www.youtube.com/playlist?list=PLIxiL2T0TdXFXjyTGv6KfYRNaGIgXpdWZ)
- Playlist ID: `PLIxiL2T0TdXFXjyTGv6KfYRNaGIgXpdWZ`
- Cách thu thập: `yt-dlp` đọc metadata trực tiếp từ YouTube (không dùng YouTube Data API key). Dữ liệu thô được lưu trong `reports/video-library-snapshot.json`; `src/content/videos.ts` được sinh tự động từ file này.
- Ngày kiểm kê: 2027-01-01 (một lần chạy, theo metadata hiện có).

## 1. Kết quả kiểm kê

| Chỉ số | Số lượng |
|---|---:|
| Video trong playlist nguồn | 84 |
| Video bổ sung ngoài playlist | 1 |
| **Tổng video trong thư viện** | **85** |
| Video phân loại được | 79 |
| Video chưa phân loại (`unclassified`) | 6 |
| Video không còn khả dụng | 0 |
| Tổng thời lượng | 13 giờ 46 phút 49 giây (49.609 giây) |

Các video bổ sung được tách riêng: `z8dEtOLY-uY` — "Giải bài tập kinh tế chính trị mác lênin - Dạng 1" (kênh Lê Quang Dũng, 1.177 giây). Video này có nhãn "Video bổ sung" và `playlistPosition: null`; nó không làm thay đổi thứ tự 84 video trong playlist.

## 2. Phân bố theo chương

| Chương | Số video |
|---|---:|
| Chương 1 | 0 |
| Chương 2 | 26 |
| Chương 3 | 22 |
| Chương 4 | 8 |
| Chương 5 | 12 |
| Chương 6 | 11 |
| Chưa phân loại | 6 |
| **Tổng** | **85** |

Chương 1 hiện không có video trong playlist này. Danh sách "Chưa phân loại" vẫn được hiển thị riêng; website không tự suy đoán chương cho các video này.

## 3. Danh sách video chưa phân loại

| Vị trí | YouTube ID | Tiêu đề | Lý do chưa gán chương |
|---|---|---|---|
| 01 | `fD6DLlBRsSU` | LỜI MỞ ĐẦU \| KINH TẾ CHÍNH TRỊ MÁC - LÊNIN | Metadata không nêu chương/phần và không đủ chủ đề rõ ràng. |
| 74 | `iQB6vwA0WSM` | "Chủ nghĩa tư bản" là gì? | Metadata không nêu chương/phần và không đủ chủ đề rõ ràng. |
| 75 | `LdGhcpIs-fg` | Hướng dẫn tải tài liệu MIỄN PHÍ trên tailieutot.com \| Kho tài liệu học tập Miễn phí | Video hướng dẫn/tài liệu, không phải bài giảng chương cụ thể. |
| 76 | `eMbloKP-uq4` | Hướng dẫn tạo video bài giảng sinh động và chuẩn | Video hướng dẫn sản xuất video, không thuộc nội dung 6 chương. |
| 82 | `ZaT7hKx9pls` | Mẫu Game Trắc nghiệm Kinh tế chính trị (có thể tham khảo cho các môn khác) | Công cụ mẫu/đố trắc nghiệm, không gán chắc chắn cho một chương. |
| Bổ sung | `z8dEtOLY-uY` | Giải bài tập kinh tế chính trị mác lênin - Dạng 1 | Video ngoài playlist; metadata không nêu chương. |

## 4. File liên quan

### Đã tạo

- `src/content/video-types.ts` — kiểu `Video`, `VideoChapter`, metadata chương, helper `getChapterInfo`.
- `src/content/videos.ts` — dữ liệu 85 video, sinh tự động; không sửa tay.
- `src/content/videos.test.ts` — kiểm tra thứ tự, ID, URL, thumbnail, phân loại, phủ chương 1–6.
- `scripts/build_video_data.py` — chuyển snapshot JSON sang `videos.ts`, có `--check`.
- `reports/video-library-snapshot.json` — metadata thô từ YouTube (84 playlist + 1 video bổ sung).
- `reports/video-library-report.md` — báo cáo này.
- `reports/video-inventory.csv` — bảng kiểm kê CSV để tra cứu/Excel.
- `src/lib/videoProgress.ts` — normalize/trạng thái watched/saved/playback.
- `src/lib/videoProgress.test.ts` — 4 test.
- `src/lib/videoLibrary.ts` — lọc, sắp xếp, thống kê, gợi ý, điều trước/sau.
- `src/lib/videoLibrary.test.ts` — 6 test.
- `src/components/VideoLibrary.tsx` — giao diện thư viện, trình phát, lọc, tìm kiếm.
- `reports/video-upgrade-handover.md` — báo cáo bàn giao/chiến dịch triển khai.

### Đã sửa

- `src/types.ts` — thêm `VideoProgressEntry`, `VideoProgressState`, `AppState.videoProgress`.
- `src/lib/storage.ts` — đưa `videoProgress` vào state rỗng, normalize, import/export, clear.
- `src/lib/storage.test.ts` — thêm 2 test persistence/migration.
- `src/pages/Theory.tsx` — nối tab Video với thư viện, liên kết lý thuyết ↔ video, nút mở bài tập theo chương.
- `src/pages/Bank.tsx` — đọc `?chapter=` trong hash để mở đúng chương từ video.
- `src/components/ui.tsx` — `Card` nhận `id` cho vùng trình phát.
- `src/styles.css` — style thư viện video, trình phát, responsive, dark/light.
- `package.json` — thêm test video và script `data:videos`.

## 5. Kiểm thử và kiểm tra

Chạy:

```bash
npm run check
```

Kết quả cuối cùng:

- TypeScript: sạch (`tsc --noEmit` không lỗi).
- Test: **36 pass / 0 fail**, 11 suites (bao gồm 6 test dữ liệu video, 6 test thư viện, 4 test tiến độ, 2 test storage).
- Validate dữ liệu: 957 câu hỏi, 957 có option, 956 có đáp án, 0 lỗi, 3 warning (warning cũ, không do thay đổi video).
- Build: thành công, `dist/assets/app-*.js` và `dist/assets/app-*.css`.

Kiểm tra trình duyệt thực tế (app build được serve tại `http://127.0.0.1:4173`):

- Desktop 1440px: lưới 4 cột bộ lọc, 2 cột tiến độ, 3 thẻ video 330px; không tràn ngang.
- Mobile 390px: 1 cột thẻ, iframe 296×167 (16:9), 3 nút thao tác player gọn trong 296px; không tràn ngang.
- Dark mode/light mode: nền/chữ/thẻ đổi đúng; player và filter vẫn đọc được.
- Chọn video: chỉ có 1 iframe, đúng video được chọn; chọn video khác thì iframe cũ bị gỡ, không giữ iframe cũ.
- Video trước/sau: đổi đúng iframe và tiêu đề; đóng player thì iframe bị gỡ.
- Lọc chương/chủ đề/từ khóa/trạng thái: đúng số kết quả; "Đặt lại"/"Xem toàn bộ" trả về 85/85.
- Tìm kiếm không khớp: hiện trạng thái "Không có video nào khớp bộ lọc".
- Tiến độ: mở video **không** tự đánh dấu đã xem; bấm "Đánh dấu đã xem" mới tăng số đã xem; tải lại trang vẫn giữ watched/saved.
- Lý thuyết → video: bấm video liên quan trong ghi chú chuyển sang tab Video và phát đúng video.
- Video → lý thuyết: bấm "Ghi chú" trên thẻ video chuyển về chương và cuộn tới danh sách ghi chú (có hỗ trợ scroll sau khi tab thay đổi).
- Video → câu hỏi: bấm "Làm câu hỏi ôn tập" chuyển sang `#/bank?chapter=2` và Ngân hàng chọn sẵn Chương 2 (161 câu).

## 6. Lỗi đã sửa trong đợt này

- Lỗi TypeScript do `playlistPosition: null` bị in thành identifier `None` trong generator — đã phát ra literal `null`.
- Lỗi import/export kiểu `VideoProgressState` — đưa về `../types` và import `createEmptyVideoProgress` từ `videoProgress`.
- Lỗi số arguments của `sortVideos` — thêm tham số mặc định `progress`.
- Thứ tự sắp xếp "chưa xem trước" bị đảo so với mong đợi — sửa so sánh watched/unwatched.
- Scroll từ thẻ video "Ghi chú" tới ghi chú lý thuyết bị lệch vì tab và layout đổi ngay sau click — thêm effect chờ 400ms để cuộn sau khi render.
- `Card` không nhận `id` nên không thể đặt `id="video-player"` — mở `Card` cho phép `id`.
- Thiếu `onPracticeChapter` trong props/ghi destructure — bổ sung và typecheck lại.

## 7. Hướng dẫn cập nhật metadata video trong tương lai

1. Cập nhật metadata từ playlist (ví dụ bằng `yt-dlp --flat-playlist` rồi lấy metadata từng video; hoặc API tương đương) và ghi đè `reports/video-library-snapshot.json`.
2. Chạy:

   ```bash
   python scripts/build_video_data.py
   npx tsc --noEmit
   npm test
   npm run check
   ```

3. Nếu thêm video mới, kiểm tra lại các video mới có tiêu đề/chương rõ ràng. Không thêm chương khi không có căn cứ; chúng sẽ nằm ở "Chưa phân loại".
4. Commit `reports/video-library-snapshot.json`, `src/content/videos.ts`, `scripts/build_video_data.py` và test liên quan cùng nhau.
5. Sau deploy GitHub Pages, service worker hiện dùng chiến lược network-first cho file app và có `APP_SHELL` cache rơi về khi offline. Vì asset build có tên hash, phiên bản mới sẽ được tải lại; nếu sửa `public/sw.js` hoặc registration URL, cần tăng version (`ktct-shell-v6`, `sw.js?v=7`) để ép trình duyệt cập nhật worker.

## 8. Hạn chế / ghi chú

- Không có YouTube Data API key; metadata là dữ liệu công khai từ YouTube tại thời điểm thu thập. Video có thể bị ẩn/xóa sau đó; trạng thái `availability` được kiểm tra và hiển thị nếu không còn public.
- Website không tự tăng tiến độ dựa trên thời lượng phát (không giả lập % hoàn thành). Người dùng bấm thủ công "Đánh dấu đã xem"; mở iframe không tự đánh dấu.
- Không tự động chuyển sang video tiếp theo. Điều hướng trước/sau là thao tác rõ ràng của người dùng.
- Trình phát dùng iframe YouTube-nocookie; hành vi autoplay/đóng băng phụ thuộc policy của trình duyệt/YouTube. Nút "Mở trên YouTube" luôn có cho trường hợp iframe không phát được.
- Chương 1 chưa có video trong playlist; đây là dữ liệu nguồn, không phải lỗi của website.