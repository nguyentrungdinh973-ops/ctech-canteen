# CTECH Canteen — Website Đặt Đồ Ăn & Đồ Uống

Website đặt món ăn căng tin & đồ uống **Coffee Shop & Cake** tại **Tầng 1 Tòa N05, Trường Cao đẳng Kỹ thuật – Công nghệ Bách Khoa (CTECH)** (60 Quốc lộ 1A, Thường Tín, Hà Nội).

## Tính năng chính
- **Thực đơn món ăn & đồ uống thật** (cập nhật menu *Coffee Shop & Cake* từ bảng phấn tại căng tin) kèm hình ảnh thực tế tại `assets/canteen/`.
- **Địa điểm giao hàng theo đúng bố cục trường CTECH** (`N01`–`N05`, `Quảng trường Hoa Sen`, `Khu Thể chất & Sân bóng đá`).
- **Định vị GPS & bản đồ tương tác** cho đơn **ngoài trường**: tự tính khoảng cách đường đi ước tính (`10.000đ` km đầu + `5.000đ/km`) và tạo link chỉ đường Google Maps cho shipper.
- **Tài khoản phân quyền** (`Admin` / `Nhân viên nhận đơn` / `Khách hàng`) đăng ký bằng Gmail & SĐT chống tạo trùng lặp.
- **Ví sinh viên CTECH** khởi tạo `0đ` theo từng tài khoản, hỗ trợ gửi yêu cầu nạp tiền chờ Admin duyệt.
- **Quản lý thực đơn hàng ngày** cho nhân viên & Admin.
- **Báo cáo doanh thu & biểu đồ** + xuất CSV cho Admin.
- **Đánh giá & chấm sao** từ khách hàng / sinh viên.

## Bảo mật & Cơ sở dữ liệu
- Mật khẩu được băm bằng `PBKDF2-SHA256` kèm salt ngẫu nhiên và tự khóa 60 giây khi nhập sai 5 lần liên tiếp.
- Sẵn file schema PostgreSQL + Row Level Security (RLS) tại `supabase/canteen_schema.sql` để kết nối Supabase dùng chung.
- Không công khai mật khẩu quản trị trên giao diện public; vui lòng đổi mật khẩu ngay sau lần đăng nhập đầu tiên.

## Chạy cục bộ (Windows)
```powershell
powershell -ExecutionPolicy Bypass -File .\server.ps1
```
Mở `http://127.0.0.1:8080/` trên trình duyệt.

> Lưu ý: Hiện tại dự án là bản frontend tĩnh (dữ liệu lưu trong `localStorage` của từng trình duyệt).
