# Cổng đăng ký thuế TNCN – Sondax Travel

Trang web tĩnh (GitHub Pages) để người lao động tự kê khai:
- **Đăng ký / thay đổi mã số thuế cá nhân** → dữ liệu cho tờ khai 05-ĐK-TH-TCT
- **Đăng ký người phụ thuộc** → giấy ủy quyền 41/UQ-ĐKT, bảng kê 07/XN-NPT-TNCN (NLĐ tải PDF để ký), dữ liệu cho tờ khai 20-ĐKT-TH

Hồ sơ gửi về **Google Apps Script** của công ty:
- Ghi vào Google Sheet (tab `MST`, `NPT`)
- Lưu ảnh giấy tờ và file Word tờ khai vào Google Drive (mỗi hồ sơ một thư mục)
- Gửi email báo về **hr@sondaxtravel.com**

Không có dữ liệu cá nhân nào nằm trong kho mã này.

---

## Bước 1 – Tạo nơi nhận hồ sơ (Google Sheet + Apps Script), khoảng 5 phút

Dùng tài khoản Google mà Phòng Nhân sự sẽ dùng để xem hồ sơ.

1. Vào https://sheets.new và đặt tên bảng tính, ví dụ `Sondax - Đăng ký thuế`.
2. Chọn menu **Tiện ích mở rộng → Apps Script**.
3. Xóa toàn bộ nội dung có sẵn. Dán nội dung file `apps-script/Code.gs`, rồi bấm **Lưu** (biểu tượng đĩa mềm).
4. Ở thanh trên cùng, chọn hàm **`caiDat`** và bấm **Chạy**.
   - Google sẽ hỏi cấp quyền: chọn tài khoản → **Nâng cao** → **Đi tới … (không an toàn)** → **Cho phép**.
   - Cảnh báo "không an toàn" xuất hiện vì đây là mã tự viết, chưa qua Google kiểm duyệt.
5. Bấm **Triển khai → Tùy chọn triển khai mới**:
   - Biểu tượng bánh răng → chọn **Ứng dụng web**
   - *Thực thi với tư cách*: **Tôi**
   - *Ai có quyền truy cập*: **Bất kỳ ai**
   - Bấm **Triển khai**, rồi **sao chép URL ứng dụng web** (đuôi `/exec`).

## Bước 2 – Đưa trang lên GitHub Pages, khoảng 5 phút

1. Vào https://github.com/new:
   - Repository name: `sondax-dang-ky-thue`
   - Chọn **Public** (GitHub Pages miễn phí yêu cầu kho công khai)
   - Bấm **Create repository**.
2. Bấm **uploading an existing file**. Kéo thả **toàn bộ nội dung bên trong** thư mục đã giải nén (gồm `index.html`, các thư mục `assets`, `apps-script`…) → **Commit changes**.
3. Mở file `assets/config.js` trên GitHub → biểu tượng bút chì. Dán URL ở Bước 1 vào giữa hai dấu nháy của `SCRIPT_URL` → **Commit changes**.
4. Vào **Settings → Pages**:
   - *Source*: **Deploy from a branch**
   - *Branch*: **main** / **(root)**
   - Bấm **Save**.
5. Sau 1–2 phút, trang chạy tại: `https://<tên-tài-khoản-github>.github.io/sondax-dang-ky-thue/`

## Bước 3 – Gửi thử

Gửi một hồ sơ mẫu ở mỗi luồng và kiểm tra:
- Email báo về hr@sondaxtravel.com
- Dòng mới trong Sheet
- Thư mục hồ sơ trong Drive: `Sondax - Hồ sơ đăng ký thuế`

Sau đó xóa dòng và thư mục thử.

## Dùng hằng ngày (Phòng Nhân sự)

- Mỗi hồ sơ có một **mã hồ sơ** (MST-2026-0001, NPT-2026-0001…). Thư mục tương ứng chứa:
  - ảnh giấy tờ
  - file Word: tờ khai 05 hoặc 20 của riêng hồ sơ đó, giấy ủy quyền 41, bảng kê 07
- Menu **Sondax HR** trong Sheet xuất **tờ khai tổng hợp (Word)** cho tất cả dòng có cột *Trạng thái* còn trống. Có 3 lựa chọn:
  - 05 – đăng ký lần đầu
  - 05 – thay đổi thông tin
  - 20-ĐKT-TH

  Sau khi xuất, có thể đánh dấu các dòng là "Đã lập tờ khai".
- NLĐ đăng ký người phụ thuộc vẫn phải nộp **bản gốc giấy ủy quyền có chữ ký tay**, kèm bảng kê 07 nếu có.

## Sửa nội dung

- Thông tin công ty, hạn nộp, tháng bắt đầu giảm trừ: `assets/config.js` (trang web) và phần `CFG` đầu file `Code.gs` (Apps Script).
- Sau khi sửa `Code.gs`, vào **Triển khai → Quản lý tùy chọn triển khai → bút chì → Phiên bản: Phiên bản mới → Triển khai**. URL giữ nguyên.

## Lưu ý

- **Mẫu tờ khai:** tờ khai 05 đang theo mẫu 05-ĐK-TH-TCT (TT 86/2024). Mẫu tương ứng theo TT 90/2026 là 05-ĐKT-TH. Cần đối chiếu trước khi nộp.
- **Bảo mật:**
  - Ảnh CCCD nằm trong Drive của tài khoản đã cài Apps Script, chỉ người được chia sẻ mới xem được.
  - Không chia sẻ thư mục Drive và Sheet ra ngoài.
- **Giới hạn gửi email:** tài khoản Google thường gửi được khoảng 100 email/ngày, Google Workspace khoảng 1.500 email/ngày. Mức này đủ cho đợt đăng ký.
