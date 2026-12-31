# Quản lý giáo viên

Ứng dụng quản lý giáo viên bằng React, Express.js và MongoDB/Mongoose. Các collection được Mongoose tạo tự động khi ứng dụng kết nối; không cần MySQL hay migration SQL.

## Chạy trên Windows

1. Cài và khởi động MongoDB Community Server (hoặc dùng MongoDB Atlas).
2. Sao chép `.env.example` thành `.env` trong thư mục gốc. Mặc định URI local là:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/teacherhub
   ```

   Nếu dùng Atlas, thay bằng connection string do Atlas cung cấp.
3. Trong PowerShell, từ thư mục dự án cài packages, xem trước rồi nạp dữ liệu mẫu:

   ```powershell
   npm install
   npm run seed:mock -- --dry-run
   npm run seed:mock
   npm run dev
   ```

   Nếu dùng pnpm, thay `npm install` bằng `pnpm install`; có thể chạy `pnpm seed:mock -- --dry-run`, `pnpm seed:mock` và `pnpm dev` tương ứng.
4. Mở `http://localhost:3000`.

Ba file mẫu đã nằm sẵn trong `data/mock-data/`; lệnh seed đọc trực tiếp từ các file local, không cần truy cập GitHub hay tải thêm. Lệnh sẽ upsert 23 users, 21 hồ sơ giáo viên hợp lệ và 6 vị trí vào ba collections `users`, `teachers`, `teacherPositions`. Lệnh không xóa collections khác; để tránh xung đột, nên dùng database demo trống. Hai hồ sơ giáo viên không có user TEACHER hợp lệ sẽ bị bỏ qua. Các teacher/vị trí mẫu được đặt `isDeleted=false` để hiện trong giao diện.

Không cần chạy `npm run db:migrate`. Lệnh này chỉ nhắc rằng ứng dụng dùng MongoDB/Mongoose.

## Scripts

- `npm run dev`: chạy server phát triển và Vite.
- `npm run build` / `npm start`: build và chạy production.
- `npm run check`: kiểm tra TypeScript.
- `npm test`: chạy test.
- `npm run seed:mock`: nạp dữ liệu mẫu local.
- `npm run db:migrate`: không làm DDL SQL; nhắc cấu hình MongoDB và không yêu cầu migration.

REST APIs: `GET/POST /teachers`, `GET/POST /teacher-positions`, và `PATCH /teacher-positions/:id`.
