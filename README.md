# Đà Lạt Notebook — Sổ Tay Du Lịch Cá Nhân

Ứng dụng web tĩnh (PWA) ưu tiên giao diện điện thoại, tổng hợp các địa điểm tại **TP. Đà Lạt & cung đường lân cận** từ danh sách Google Maps `Want to go` của bạn.

## Tính năng chính
- **114 địa điểm Đà Lạt & lân cận** được lọc từ danh sách 239 điểm gốc: **99 điểm đang hoạt động** (30 Lưu trú, 35 Quán ăn, 19 Cà phê, 12 Tham quan, 3 Khác) và **15 điểm đã đóng cửa / tạm ngưng** được tách vào mục ẩn.
- **Trạng thái giờ mở cửa real-time (giờ Đà Lạt UTC+7):** Tự động tính `Đang mở`, `Chưa tới giờ`, `Hết giờ` hoặc `Nghỉ hôm nay`.
- **Tóm tắt đánh giá nổi bật + Ghi chú cá nhân + Chấm điểm riêng.**
- **Định vị GPS "Gần tôi"**: Sắp xếp các địa điểm theo khoảng cách km thực tế và mở chỉ đường 1 chạm sang Google Maps.
- **Bản đồ tương tác Leaflet + OpenStreetMap (0đ)** phân màu theo 5 nhóm.
- **Lịch trình chuyến đi:** Nhập Ngày đến – Ngày về để tự chia ngày, gán điểm từ `+ Ngày`, hỗ trợ `Đổi ngày` và nhấn giữ 2 giây `Xóa`.
- **Thêm điểm mới:** Hỗ trợ thêm nóng trực tiếp trên điện thoại hoặc lưu vào Google Maps rồi đồng bộ qua GitHub Actions miễn phí.

## Cách đưa lên GitHub Pages miễn phí (0đ)
1. Tạo 1 repository mới trên GitHub (ví dụ `dalat-notebook`).
2. Upload toàn bộ thư mục dự án (trừ thư mục `_refs/` nếu có) lên nhánh `main`.
3. Vào **Settings → Pages → Build and deployment**: chọn **Deploy from a branch** → nhánh `main` / `/ (root)` → Save.
4. Mở link `https://<username>.github.io/dalat-notebook` trên Safari (iPhone) hoặc Chrome (Android) → chọn **"Thêm vào màn hình chính"** để dùng như app.
5. App tự lấy quán mới từ Google Maps mỗi ngày lúc 05:00. Muốn lấy ngay khi bấm nút **Cập nhật**, tạo [fine-grained token](https://github.com/settings/personal-access-tokens/new) chỉ cho repo này, quyền **Actions: Read and write**, rồi dán vào mục đồng bộ ở tab Sổ tay. Token chỉ lưu trên máy bạn.

## Khi sửa mã
- Không cần bước build. Thư viện (Tailwind, Leaflet) và font nằm sẵn trong `vendor/` để app chạy được khi mất mạng.
- `index.html` và `data/places.json` tự cập nhật trên máy đã cài khi có mạng. Nếu đổi file trong `vendor/` hoặc `icons/`, tăng số trong `SHELL_CACHE` ở `sw.js`.
- Bản đồ và ảnh quán chỉ xem được khi mất mạng nếu trước đó đã mở qua lúc có mạng.
- File sao lưu JSON không chứa GitHub token.
- Khi ra phiên bản mới, đổi `APP_VERSION` trong `index.html` (hiện ở cuối tab Sổ tay) và ghi vào mục dưới đây.

## Lịch sử phiên bản
### 1.02 (22/12/2026)
- Tag "Đã thêm gần đây" hiện 20 quán mới lưu nhất; quán thêm trong 30 ngày có nhãn "Mới thêm".

### 1.01 (22/12/2026)
- Sửa được mọi quán bằng nút bút chì: tên, nhóm, khu vực, giờ mở cửa, số sao, ảnh từ điện thoại. Có nút khôi phục thông tin gốc.
- Nút Google Maps mở trang của quán; ảnh quán mờ dần vào nền thẻ.
- Tự lấy quán mới từ Google Maps mỗi ngày; nút Cập nhật lấy ngay nếu đã nhập token.
- Đổi ngày chuyến đi không làm mất lịch trình; app chạy được khi mất mạng; tự nhận bản mới.
- File sao lưu có cả ảnh đã thêm và không chứa token.
