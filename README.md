# CTECH Canteen — Website Đặt Đồ Ăn & Đồ Uống

Website đặt món ăn căng tin & đồ uống **Coffee Shop & Cake** tại **Tầng 1 Tòa N05, Trường Cao đẳng Kỹ thuật – Công nghệ Bách Khoa (CTECH)** (60 Quốc lộ 1A, Thường Tín, Hà Nội).

## Tính năng chính
- **Hai trang riêng**: khách chưa đăng nhập thấy trang giới thiệu (hình ảnh, món bán chạy); đăng nhập rồi thì vào thẳng thực đơn.
- **Thực đơn món ăn & đồ uống thật** (cập nhật menu *Coffee Shop & Cake* từ bảng phấn tại căng tin) kèm hình ảnh thực tế tại `assets/canteen/`.
- **Địa điểm giao hàng theo đúng bố cục trường CTECH** (`N01`–`N05`, `Quảng trường Hoa Sen`, `Khu Thể chất & Sân bóng đá`).
- **Định vị GPS & bản đồ tương tác** cho đơn **ngoài trường**: tự tính khoảng cách đường đi ước tính (`10.000đ` km đầu + `5.000đ/km`) và tạo link chỉ đường Google Maps cho shipper.
- **Giờ mở cửa** `07:00 – 19:30`, Thứ 2 – Thứ 7 (sửa tại `OPENING_HOURS` trong `data.js`). Khách chọn khung giờ có sẵn hoặc tự nhập giờ giao; ngoài giờ mở cửa thì đơn chuyển sang ngày mở cửa gần nhất. Nhân viên và Admin đóng / mở cửa riêng cho hôm nay ở trang quầy bếp.
- **Đăng nhập nhanh bằng Google** cho khách hàng; phải có số điện thoại mới đặt được món, mỗi số chỉ dùng cho một tài khoản.
- **Tài khoản phân quyền** (`Admin` / `Nhân viên nhận đơn` / `Khách hàng`). Nhân viên và tài khoản cũ vẫn đăng nhập được bằng mật khẩu.
- **Ví sinh viên CTECH** khởi tạo `0đ` theo từng tài khoản, hỗ trợ gửi yêu cầu nạp tiền chờ Admin duyệt.
- **Quản lý thực đơn hàng ngày** cho nhân viên & Admin.
- **Báo cáo doanh thu & biểu đồ** + xuất CSV cho Admin.
- **Đánh giá & chấm sao** từ khách hàng / sinh viên.

## Bảo mật & Cơ sở dữ liệu
- Mật khẩu được băm bằng `PBKDF2-SHA256` kèm salt ngẫu nhiên và tự khóa 60 giây khi nhập sai 5 lần liên tiếp.
- Sẵn file schema PostgreSQL + Row Level Security (RLS) tại `supabase/canteen_schema.sql` để kết nối Supabase dùng chung.
- Không công khai mật khẩu quản trị trên giao diện public; vui lòng đổi mật khẩu ngay sau lần đăng nhập đầu tiên.

## Bật đăng nhập Google
1. **Supabase > SQL Editor**: chạy `supabase/google_login_phone.sql`.
2. **[Google Auth Platform](https://console.cloud.google.com/auth/clients)**: tạo OAuth client loại *Web application*, thêm Authorized redirect URI `https://aqrqbdccaeynjovicjzi.supabase.co/auth/v1/callback`. Ở mục *Audience*, chọn *External* rồi *Publish app* để mọi tài khoản Google đều đăng nhập được.
3. **Supabase > Authentication > Sign In / Providers > Google**: bật lên, dán Client ID và Client Secret. Không đưa Client Secret vào mã nguồn.
4. **Supabase > Authentication > URL Configuration > Redirect URLs**: thêm `https://nguyentrungdinh973-ops.github.io/ctech-canteen/` và `http://127.0.0.1:8080/`.

## Chạy cục bộ (Windows)
```powershell
powershell -ExecutionPolicy Bypass -File .\server.ps1
```
Mở `http://127.0.0.1:8080/` trên trình duyệt.

> Lưu ý: Dự án đã kết nối trực tiếp cơ sở dữ liệu **Supabase** (`ctech-canteen`, PostgreSQL + RLS + Realtime) qua [supabase-sync.js](supabase-sync.js). Dữ liệu người dùng, thực đơn, đơn hàng và đánh giá đều dùng chung trên cloud.
