# Bản chuyển đổi công nghệ

> Tài liệu lưu trữ lịch sử. Các script hỗ trợ nhắc tới bên dưới đã được bỏ khỏi bản mã nguồn hiện tại. Không thực hiện các lệnh script trong tài liệu này; xem [README hiện tại](../../README.md) để chạy BE và FE riêng.

## Mở solution trong Visual Studio

Mở `VanBan.sln` tại thư mục gốc repository; solution chứa project `backend/VanBan.Api.csproj`. Cài Visual Studio hỗ trợ .NET 10 và workload ASP.NET. Frontend React nằm riêng tại `frontend/`, chạy bằng npm theo `frontend/README.md`.

Build backend từ thư mục gốc: `dotnet build VanBan.sln`. Cấu hình SQL Server theo `DATABASE.md` trước khi chạy ứng dụng.

## Cấu trúc theo yêu cầu review

Source hiện có `Controller → IService/Service → IRepository/Repository`, Entity tiếng Anh và EF Core Migrations. Xem [ARCHITECTURE.md](ARCHITECTURE.md) để đối chiếu từng yêu cầu và [DATABASE.md](DATABASE.md) để hiểu `DefaultConnection`, cấu hình SQL Server và lệnh `--migrate`. Thay đổi source này không tự cập nhật website hoặc database đang phục vụ.

## Website đang chạy

Địa chỉ: **https://xuong-van-ban-hanh-chinh.vercel.app**. Giao diện React giữ form và màu cũ, phục vụ từ Vercel; API ASP.NET Core .NET 10 và database SQL Server chạy trên PC qua Cloudflare Tunnel có khóa server-side. Node Function trên Vercel chỉ chuyển tiếp yêu cầu, không xử lý nghiệp vụ hoặc truy cập database.

Database online hiện tại: `localhost\SQL2025`, `XuongVanBanDotnet_20261127_Online`. Đã đối chiếu bản xuất Neon cuối trước chuyển website: 12 bảng, 454 bản ghi, mọi dòng/cột khớp. Tài khoản và mật khẩu cũ được giữ; đăng nhập lại vì phiên cũ đã thu hồi. Các thay đổi sau chuyển website được lưu vào SQL Server trên PC, không tự đồng bộ sang Neon hoặc database local `Verified`.

PC cần bật, có Internet và giữ C#/cloudflared hoạt động. Sau khởi động lại Quick Tunnel sẽ đổi URL và khóa launcher; cần cập nhật biến môi trường bí mật Vercel và triển khai lại. Xem [hướng dẫn vận hành](DEPLOY-VERCEL-LOCAL.md). Không chia sẻ file `private/vercel-local-latest.json` vì chứa khóa kết nối.

Các mục dưới đây ghi lại quá trình chuẩn bị ban đầu. Website đã chuyển sang mô hình trên theo yêu cầu triển khai tiếp theo của người dùng.

Yêu cầu: backend C# ASP.NET Core **.NET 10**, frontend **React + TypeScript + Tailwind CSS**, database **Microsoft SQL Server**.

Thư mục này là bản chuyển đổi riêng. Mã nguồn `../web-thuc-hanh`, website đang online và database Neon được giữ nguyên trong quá trình chuẩn bị. Không dùng lại cấu hình Vercel Python cho backend C#.

## Chạy tại máy

Cần .NET SDK 10, Node.js tương thích phiên bản Vite trong `frontend/package.json`, SQL Server và quyền truy cập database đã chuẩn bị. Xem hướng dẫn chi tiết trong `backend` và `database` để khởi tạo hoặc nhập dữ liệu.

Tại máy đã chuyển dữ liệu này, nhấp `chay-web.bat`, rồi mở **http://localhost:5080**. Script build React và .NET ở lần đầu, sau đó chạy chung giao diện/API bằng .NET. Không cần Python để sử dụng ứng dụng. Giữ cửa sổ đang chạy. Sau khi sửa mã, dùng `./run-local.ps1 -Rebuild`. Để đổi SQL instance hoặc database, truyền `-Server`/`-Database`, hoặc đặt biến kết nối trước khi chạy. Script không tự tạo hoặc nhập database.

Trong PowerShell, từ thư mục này:

```powershell
$env:ConnectionStrings__DefaultConnection = 'Server=localhost\SQL2025;Database=XuongVanBanDotnet_20261127_Verified;Integrated Security=True;Encrypt=True;TrustServerCertificate=True'
./start.ps1
```

`TrustServerCertificate=True` chỉ dành cho SQL Server cục bộ dùng chứng chỉ tự ký. Máy chủ thật cần chứng chỉ hợp lệ và xác minh TLS.

Terminal thứ hai:

```powershell
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Mở địa chỉ Vite hiển thị trong terminal. Frontend chuyển `/api` tới backend cổng 5080. Giữ cả hai terminal đang chạy. Không có mật khẩu quản trị mặc định; dùng tài khoản đã chuyển hoặc tạo quản trị theo hướng dẫn backend.

## Dữ liệu hiện tại

Website online trước chuyển đổi dùng Neon/PostgreSQL. Database SQL Server cũ có thể thiếu thay đổi mới. Công cụ `export-neon-snapshot.py` đọc nhất quán dữ liệu mới nhất từ Neon, giữ nguyên ID, tên cột, hash mật khẩu, nội dung và bản nháp; đánh dấu phiên đăng nhập là đã thu hồi trong bản xuất. Công cụ không thay đổi nguồn.

Đây là tiện ích chuyển dữ liệu ngoại tuyến dùng Python/Psycopg sẵn có tại máy; ứng dụng mới không dùng Python để phục vụ API.

```powershell
python export-neon-snapshot.py --env-file '../web van ban hanh chinh.env.neon.local.txt' --schema-backup '../RIENG-TU-database-20261127-115606.zip' --output 'private/RIENG-TU-neon-moi.zip'
```

ZIP chỉ được ghi vào `private/`, từ chối ghi đè. Bản sao chứa dữ liệu riêng tư, không đưa lên GitHub, thư mục web hoặc gói chia sẻ. Import vào database SQL Server mới, đối chiếu số dòng và nội dung, rồi kiểm thử trước khi thay đường kết nối của hệ thống.

Snapshot chỉ phản ánh thời điểm xuất. Khi đưa bản mới lên online, cần dừng ghi ngắn hạn ở bản cũ, xuất/nhập lần cuối và xác minh trước khi chuyển truy cập. Chưa tự triển khai hoặc chuyển website online trong công việc chuẩn bị này.

Bản nhập đã đối chiếu tại máy này: `localhost\SQL2025`, database `XuongVanBanDotnet_20261127_Verified`. Đối chiếu 12 bảng, 454 dòng và mọi cột với snapshot mới nhất tại thời điểm xuất đã đạt; 39 phiên cũ đều thu hồi. Đăng nhập bằng tài khoản và mật khẩu hiện có. Database thử nhập đầu tiên `XuongVanBanDotnet_20261127` được giữ lại, không dùng để chạy bản cuối.

## Tham khảo kiến trúc

- [dotnet/eShop](https://github.com/dotnet/eShop): cách tổ chức dịch vụ ASP.NET Core và truy cập dữ liệu.
- [dotnet/Open-XML-SDK](https://github.com/dotnet/Open-XML-SDK): tạo tài liệu Word trên .NET.
- [Psycopg transactions](https://www.psycopg.org/psycopg3/docs/basic/transactions.html): transaction chỉ đọc khi lấy snapshot Neon.

Các nguồn dùng để đối chiếu ý tưởng; chi tiết thư viện và kiểm chứng được ghi tại tài liệu của từng phần.

## Đóng gói và máy chủ

`./package-source.ps1` tạo ZIP mã nguồn mới kèm SHA256SUMS, loại trừ dữ liệu riêng, dependency đã cài và tệp build. Gói này không chứa tài khoản hoặc chuỗi kết nối. Không xóa mã nguồn cũ.

Gói cập nhật giao diện cũ là `GOI-CHUYEN-DOI-DOTNET10-REACT-SQLSERVER-20261127-v3.zip`: giữ React/TypeScript/Tailwind nhưng khôi phục form, bố cục và màu navy/vàng đồng từ dự án gốc. Các gói trước được giữ lại; dùng `-v3` cho yêu cầu giao diện mới nhất. Xem [kết quả kiểm chứng](KIEM-CHUNG.md).

`Dockerfile` build frontend rồi đặt vào `wwwroot` của backend để phục vụ cùng origin. Máy chủ cần hỗ trợ ASP.NET Core 10 hoặc Docker và kết nối được SQL Server. Đặt `ConnectionStrings__DefaultConnection` bằng cơ chế quản lý bí mật của máy chủ; đặt `AllowedHosts` thành hostname thật. Với reverse proxy HTTPS cần cấu hình proxy tin cậy, chứng chỉ và cookie HTTPS theo hướng dẫn backend. SQL Server là dịch vụ riêng, không được đóng vào image ứng dụng.

Dockerfile chưa được chạy tại máy này nếu không có Docker; build .NET/React tại máy được báo riêng trong kết quả kiểm chứng. Không tự tạo tài nguyên cloud hoặc triển khai thay website online.
