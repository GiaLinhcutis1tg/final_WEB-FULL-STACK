# Kiến trúc — Quản lý giáo viên

## Stack
Frontend dùng React, TypeScript và Vite. Backend dùng Express.js để cung cấp REST API. Dữ liệu nghiệp vụ lưu trong MongoDB qua Mongoose; `MONGODB_URI` được nạp từ `.env`.

## Collections và quan hệ
- `users`: thông tin cá nhân và vai trò TEACHER.
- `teachers`: liên kết tới user, mã giáo viên 10 chữ số duy nhất, trạng thái, thời gian công tác, vị trí công tác và danh sách bằng cấp.
- `teacherPositions`: mã vị trí duy nhất, tên, mô tả và trạng thái hoạt động/xóa mềm.

Email user, mã giáo viên và mã vị trí có unique index. API danh sách giáo viên hỗ trợ `page`, `limit` và `search`; dữ liệu vị trí được populate vào hồ sơ giáo viên. Khi tạo hồ sơ, API xác thực dữ liệu, kiểm tra vị trí đang hoạt động, tạo user trước rồi mới tạo hồ sơ giáo viên. Mã được sinh bằng nguồn số ngẫu nhiên mật mã; unique index MongoDB ngăn lưu trùng.

## Cấu trúc
`client/src/pages/Home.tsx` là giao diện bảng và drawer; `client/src/pages/home.css` định kiểu. `server/_core/index.ts` khởi chạy Express và đăng ký REST API; `server/teacher-api.ts` định nghĩa model, validation và routes; `server/mongo.ts` quản lý kết nối. JSON mẫu nằm trong `data/mock-data/`; `scripts/seed-mock-data.mjs` nạp chúng vào database demo.

## Local development
Cấu hình `MONGODB_URI` trong `.env`, sau đó chạy `npm run seed:mock` nếu muốn nạp dữ liệu mẫu và `npm run dev`. Mongoose tự tạo collections và indexes khi cần; không cần migration SQL.
