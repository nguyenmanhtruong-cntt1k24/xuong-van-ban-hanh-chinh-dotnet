# Xưởng văn bản hành chính

Các file mã nguồn và script có ghi chú **Công dụng file** ở đầu file. File JSON thuần, ảnh và file tự sinh được giải thích tại [README backend](backend/README.md) và [README frontend](frontend/README.md) để giữ đúng định dạng.

File `global.json` ở gốc chọn SDK .NET: sdk.version là 10.0.401, sdk.rollForward là latestPatch cho phép bản vá tương thích. `.gitignore` quy định file Git bỏ qua; `.dockerignore` loại file khỏi build context Docker. `README.md` này là hướng dẫn chung để người nhận chạy BE và FE.

Repository gồm hai phần chạy riêng: **backend** (ASP.NET Core .NET 10, SQL Server) và **frontend** (React, TypeScript, Vite).

```text
backend/
  VanBan.sln             # Mở backend bằng Visual Studio
  VanBan.Api.csproj      # Project ASP.NET Core
  Program.cs            # Điểm khởi động API
  Controllers/          # HTTP endpoints
  Services/             # Dịch vụ nghiệp vụ
  Repositories/         # Truy cập dữ liệu
  Data/, Entities/, Migrations/
  database/             # Schema SQL và nội dung mẫu công khai
  deploy/               # Dockerfile (tùy chọn)
frontend/
  src/                  # Giao diện và các module gọi API
  api.config.ts         # Địa chỉ backend và đường dẫn API
  package.json          # Dependency và lệnh chạy FE
```

`global.json` chọn phiên bản .NET SDK; `.gitignore` và `.dockerignore` loại file riêng tư, dependency và kết quả build. Các file này là cấu hình công cụ, không phải ứng dụng chạy thêm.

## Lưu ý khi chạy riêng trên Windows

Mở hai terminal riêng cho backend và frontend, chạy bằng các lệnh bên dưới. Dùng `npm.cmd` để tránh PowerShell chặn `npm.ps1`. Nếu cổng đang bận, dừng ứng dụng cũ bằng Ctrl+C trong terminal của nó trước khi chạy lại. Nếu CMD hỏi `Terminate batch job (Y/N)?`, nhập `Y` rồi Enter.

Giao diện ở http://127.0.0.1:5173; backend ở http://127.0.0.1:5080/api/health. Địa chỉ gốc backend có thể trả 404 khi không có bản build frontend trong wwwroot. Health cần trả `status=ready` và `database=connected`.

Chuỗi SQL bên dưới là ví dụ, cần thay đúng server/database trên máy người chạy. Trên máy phát triển hiện tại đã kiểm tra với `localhost\SQL2025`, database `XuongVanBanHanhChinh`.

## 1. Chạy backend

Cài .NET SDK 10.0.401 hoặc bản vá tương thích, SQL Server và Visual Studio hỗ trợ .NET 10 nếu dùng IDE.

Mở **`backend/VanBan.sln`** trong Visual Studio, chọn `VanBan.Api` làm startup project. Hoặc chạy từ terminal tại thư mục gốc repo:

```powershell
cd backend
$env:ConnectionStrings__DefaultConnection = 'Server=.\SQL2025;Database=XuongVanBanHanhChinh;Integrated Security=True;Encrypt=True;TrustServerCertificate=True'
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet restore VanBan.sln
dotnet run --project VanBan.Api.csproj -- --urls http://127.0.0.1:5080
```

Thay SQL instance/database theo máy. Database cần được chuẩn bị trước; xem [các lệnh khởi tạo, nhập nội dung, tạo quản trị](backend/README.md). Không có tài khoản quản trị mặc định. Backend không tự tạo hoặc nhập dữ liệu khi mở web.

## 2. Chạy frontend

Cài Node.js 22.12 trở lên (hoặc Node.js 24). Mở terminal thứ hai tại thư mục gốc repo:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Mở **http://127.0.0.1:5173**. FE gọi `/api`, Vite chuyển tiếp tới BE **http://127.0.0.1:5080**. Đổi backend trong `frontend/api.config.ts` hoặc `API_PROXY_TARGET` của `frontend/.env.local`; xem [hướng dẫn FE](frontend/README.md).

## File hỗ trợ

- Docker tùy chọn, chạy từ thư mục gốc: `docker build -f backend/deploy/Dockerfile -t vanban .`.
