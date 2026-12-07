# Xưởng văn bản hành chính

Các file mã nguồn và script có ghi chú **Công dụng file** ở đầu file. File JSON thuần, ảnh và file tự sinh được giải thích tại [README backend](backend/README.md) và [README frontend](frontend/README.md) để giữ đúng định dạng.

File `global.json` ở gốc chọn SDK .NET: sdk.version là 10.0.401, sdk.rollForward là latestPatch cho phép bản vá tương thích. `.gitignore` quy định file Git bỏ qua; `.dockerignore` loại file khỏi build context Docker. `README.md` này là hướng dẫn chung để người nhận chạy BE và FE.

Hướng dẫn HTTPS và đóng gói FE/BE cùng website: [DEPLOYMENT.md](DEPLOYMENT.md). Script `publish.ps1` tạo bản publish có React trong `wwwroot`; production gọi `/api` trên domain đang mở.

Repository gồm hai phần chạy riêng: **backend** (ASP.NET Core .NET 10, SQL Server) và **frontend** (React, TypeScript, Vite).

```text
backend/
  VanBan.sln                 # Solution gồm ba project
  VanBan.Core/               # Entity, nghiệp vụ, interface và DTO thuần
  VanBan.Infrastructure/     # SQL/EF, migration, AI, Word, CLI
  VanBan.Api/                # Controller, adapter HTTP, Program.cs
  database/                  # Schema SQL và nội dung mẫu công khai
  deploy/                    # Dockerfile (tùy chọn)
frontend/
  src/                  # Giao diện và các module gọi API
  api.config.ts         # Địa chỉ backend và đường dẫn API
  package.json          # Dependency và lệnh chạy FE
```

`global.json` chọn phiên bản .NET SDK; `.gitignore` và `.dockerignore` loại file riêng tư, dependency và kết quả build. Các file này là cấu hình công cụ, không phải ứng dụng chạy thêm.

## Lưu ý khi chạy riêng trên Windows

Frontend mặc định gọi backend local tại `https://localhost:7225`. Chạy backend trước rồi mở frontend ở terminal riêng. Dùng `npm.cmd` nếu PowerShell chặn `npm.ps1`. Nếu cổng đang bận, dừng ứng dụng cũ bằng Ctrl+C trong terminal của nó trước khi chạy lại.

Giao diện ở http://127.0.0.1:5173; backend ở https://localhost:7225/api/health. Địa chỉ gốc backend có thể trả 404 khi không có bản build frontend trong wwwroot. Health cần trả `status=ready` và `database=connected`.

Chuỗi SQL bên dưới là ví dụ, cần thay đúng server/database trên máy người chạy. Trên máy phát triển hiện tại đã kiểm tra với `localhost\SQL2025`, database `XuongVanBanHanhChinh`.

## 1. Chạy backend local

Cài .NET SDK 10.0.401 hoặc bản vá tương thích, SQL Server và Visual Studio hỗ trợ .NET 10 nếu dùng IDE.

Mở **`backend/VanBan.sln`** trong Visual Studio, chọn `VanBan.Api` làm startup project và chạy profile `https`. Nếu Visual Studio hỏi có tin cậy chứng chỉ HTTPS phát triển hay không, chọn **Yes**. Nếu chạy bằng PowerShell, mở terminal tại thư mục chứa `backend` và `frontend`:

```powershell
cd backend
$env:ConnectionStrings__DefaultConnection = 'Server=.\SQL2025;Database=XuongVanBanHanhChinh;Integrated Security=True;Encrypt=True;TrustServerCertificate=True'
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet dev-certs https --trust
dotnet restore VanBan.sln
# Tạo database rỗng trong SQL Server trước khi chạy hai lệnh sau.
dotnet run --project VanBan.Api -- --migrate
$seedPath = Join-Path (Get-Location) 'database/content-seed.json'
dotnet run --project VanBan.Api -- --import-content $seedPath
dotnet run --project VanBan.Api --launch-profile https
```

Ở lần cài đầu tiên, chấp nhận hộp thoại tin cậy chứng chỉ HTTPS nếu Windows hỏi. Các lần chạy sau chỉ cần thiết lập chuỗi kết nối trong terminal backend và chạy lệnh cuối.

Thay SQL instance/database theo máy. Database cần được chuẩn bị trước; xem [các lệnh khởi tạo, nhập nội dung, tạo quản trị](backend/README.md). Không có tài khoản quản trị mặc định. Backend không tự tạo hoặc nhập dữ liệu khi mở web.

## 2. Chạy frontend

Dùng Node.js 24. Nếu backend chạy ở địa chỉ khác, sửa `DEFAULT_BACKEND_URL` trong `frontend/api.config.ts`. Mở terminal tại thư mục chứa `backend` và `frontend`:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Mở **http://127.0.0.1:5173**. Vite tự dùng kho chứng chỉ hệ điều hành để chuyển tiếp `/api` tới backend HTTPS. Sau lần cài thư viện đầu tiên bằng `npm.cmd ci`, các lần chạy tiếp theo chỉ cần `npm.cmd run dev`.

## Kiến trúc

[ARCHITECTURE.md](ARCHITECTURE.md) giải thích trách nhiệm từng project, hướng phụ thuộc và cách kiểm chứng. Frontend React giữ cấu trúc và contract API hiện tại.

## File hỗ trợ

- Docker tùy chọn, chạy từ thư mục gốc: `docker build -f backend/deploy/Dockerfile -t vanban .`.
