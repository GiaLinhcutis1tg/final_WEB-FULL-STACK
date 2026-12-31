# Yêu cầu sản phẩm — Quản lý giáo viên

## Mục tiêu
Xây dựng ứng dụng web tiếng Việt quản lý hồ sơ giáo viên và danh mục vị trí công tác theo ảnh giao diện và đề kiểm tra cuối kỳ.

## Giao diện
Trang danh sách giáo viên cần hiển thị mã, thông tin liên hệ, trình độ cao nhất, bộ môn/vị trí công tác, địa chỉ, trạng thái và thao tác xem chi tiết. Có tìm kiếm, tải lại, tạo mới, chọn số dòng và phân trang. Drawer tạo hồ sơ gồm ảnh xem trước, họ tên, ngày sinh, số điện thoại, email, CCCD, địa chỉ, vị trí công tác và nhiều bằng cấp. Trang vị trí công tác có bảng mã, tên, trạng thái, mô tả và form tạo mới. Thiết kế quản trị sáng, bảng đầu tím nhạt, trạng thái xanh, responsive; thể hiện rõ trạng thái rỗng, lỗi kết nối và thông báo thao tác.

## API và dữ liệu
Dùng Express.js, MongoDB và Mongoose. `GET /teachers?page=&limit=&search=` trả hồ sơ đã populate thông tin user, vị trí và học vấn, có phân trang; `POST /teachers` tạo user và hồ sơ, sinh mã GV 10 chữ số ngẫu nhiên duy nhất và kiểm tra email duy nhất. `GET /teacher-positions` liệt kê vị trí chưa xóa; `POST /teacher-positions` tạo vị trí với mã duy nhất. Hỗ trợ `PATCH /teacher-positions/:id` đổi trạng thái. MongoDB collections gồm `users`, `teachers`, `teacherPositions`; teacher tham chiếu user và có danh sách ObjectId vị trí, bằng cấp là subdocuments. Dữ liệu xóa mềm được lọc khỏi danh sách.

## Chạy local
Dùng `MONGODB_URI` trong `.env`, mặc định minh họa `mongodb://127.0.0.1:27017/teacherhub`. Mongoose tự tạo collections/indexes khi kết nối; không cần `pnpm db:migrate`. Người dùng cần cài và chạy MongoDB Community Server hoặc thay URI bằng MongoDB Atlas.
