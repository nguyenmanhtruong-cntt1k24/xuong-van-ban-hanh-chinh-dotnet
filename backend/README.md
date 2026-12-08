# Backend ASP.NET Core .NET 10

## Công dụng file

Mã C# và script có ghi chú công dụng ở đầu file. Các file JSON thuần và mã do công cụ sinh được giữ nguyên định dạng; tra công dụng tại đây:

| File/thư mục | Công dụng |
| --- | --- |
| `VanBan.sln` | Mở project backend trong Visual Studio để build, chạy và debug. |
| `VanBan.Api/VanBan.Api.csproj` | Khai báo .NET target, package NuGet và schema SQL cần đưa vào bản build. |
| `VanBan.Api/Program.cs` | Khởi động web, đăng ký dịch vụ và cấu hình luồng HTTP. |
| `VanBan.Api/appsettings.json` | AllowedHosts: `*` chấp nhận mọi hostname; địa chỉ lắng nghe đặt bằng launch profile hoặc môi trường triển khai; ConnectionStrings:DefaultConnection: kết nối SQL Server; Logging: mức ghi log. Biến môi trường có thể ghi đè theo máy. |
| `global.json` | Chọn SDK .NET 10.0.401; latestPatch cho phép bản vá tương thích. |
| `.config/dotnet-tools.json` | Khai báo công cụ dotnet-ef và phiên bản; cài bằng dotnet tool restore. |
| `VanBan.Api/Controllers/` | Nhận HTTP, đọc đầu vào và gọi service. |
| `VanBan.Core/Services/` | Hợp đồng dịch vụ và lớp điều phối nghiệp vụ. |
| `VanBan.Core/Repositories/`, `VanBan.Infrastructure/Repositories/` | Hợp đồng và lớp truy cập dữ liệu SQL Server. |
| `VanBan.Core/Entities/` | Mô hình dữ liệu C# ánh xạ tới bảng/cột SQL Server. |
| `VanBan.Infrastructure/Data/` | DbContext, cấu hình SQL Server, kiểm tra schema và điều phối migration. |
| `VanBan.Infrastructure/Migrations/` | Các file thay đổi schema, designer metadata và model snapshot do EF Core sinh; không chèn comment vào mã sinh tự động. |
| `database/schema.sql` | Schema bootstrap legacy; cập nhật thông thường dùng EF Core Migrations. |
| `database/content-seed.json` | Dữ liệu mẫu/thẻ/đơn vị công khai, không chứa tài khoản và bản nháp riêng. |
| `deploy/Dockerfile` | Build FE/BE và tạo Docker image chạy ứng dụng. |

Backend C# độc lập, không gọi Python để xử lý API. SQL Server dùng EF Core cho Entity/Migration và SqlClient cho các thao tác ghi/khóa giao dịch; xuất DOCX dùng Open XML SDK. Giữ contract JSON và dữ liệu 12 bảng hiện hữu, Entity/property đặt tên tiếng Anh và ánh xạ rõ trong DbContext. Không có mật khẩu quản trị mặc định. Khi khởi động web, ứng dụng chỉ kết nối khi nhận yêu cầu và không tự tạo bảng hoặc sửa database.

Luồng xử lý: Controller (Api) → Service (Core) → interface repository (Core) → SQL implementation (Infrastructure). Core không tham chiếu ASP.NET, SQL Server hoặc Infrastructure; xem [kiến trúc](../ARCHITECTURE.md). File `VanBan.Api/appsettings.json` chứa cấu hình minh họa; ghi đè bằng biến môi trường theo SQL Server trên máy chạy. `ConnectionStrings__DefaultConnection` là biến môi trường ghi đè chuỗi kết nối `ConnectionStrings:DefaultConnection`.

## Chạy tại máy

Yêu cầu .NET SDK 10.0.401 hoặc bản vá tương thích và SQL Server 2016 trở lên. Trong PowerShell tại thư mục này:

```powershell
$env:ConnectionStrings__DefaultConnection='Server=localhost\SQL2025;Database=TEN_DATABASE;Integrated Security=true;Encrypt=true;TrustServerCertificate=true;Connect Timeout=8'
$env:ASPNETCORE_ENVIRONMENT='Development'
dotnet dev-certs https --trust
dotnet restore VanBan.sln
dotnet run --project VanBan.Api/VanBan.Api.csproj
```

`TrustServerCertificate=true` chỉ dành cho SQL Server tự ký tại máy. Máy chủ thật cần chứng thư hợp lệ, `TrustServerCertificate=false`, tài khoản ứng dụng tối thiểu quyền và bí mật truyền bằng biến môi trường hoặc kho bí mật. Không đặt chuỗi kết nối vào frontend hoặc Git. `DATABASE_URL` của Neon không được backend này dùng.

Chạy React Vite tại http://localhost:5173; Axios gọi trực tiếp https://localhost:7225/api với credentials. Development cho phép CORS cho localhost/127.0.0.1 cổng 5173/4173. API dùng cookie HttpOnly `xuong_phien`, SameSite=None khi HTTPS Development; production giữ Strict. Mỗi API dữ liệu cần `X-Account-ID` khớp tài khoản trong cookie. Không cần header này cho đọc phiên hiện tại và đăng nhập/đăng ký/đăng xuất.

## Cài dữ liệu và tài khoản bằng CLI

Các lệnh dưới đây chỉ chạy khi người vận hành gọi tường minh; web không chạy chúng tự động.

```powershell
# Database đích đã được tạo riêng, không dùng database sản xuất để thử.
dotnet run --project VanBan.Api/VanBan.Api.csproj -- --migrate
$seedPath = Join-Path (Get-Location) 'database/content-seed.json'
dotnet run --project VanBan.Api/VanBan.Api.csproj -- --import-content $seedPath
dotnet run --project VanBan.Api/VanBan.Api.csproj -- --create-admin
dotnet run --project VanBan.Api/VanBan.Api.csproj -- --export-content private/noi-dung-moi.json
```

`--initialize`/`--migrate` chạy EF Core Migrations trên database đã tồn tại. Database chưa có bảng nghiệp vụ được tạo schema; database đủ 12 bảng legacy chỉ ghi baseline khi cột/kiểu/khóa/constraint khớp; schema thiếu hoặc lệch bị từ chối thay vì tự chắp vá. Chỉ cần chạy một trong hai lệnh, không cần chạy cả hai. `--import-content` thêm ID còn thiếu, giữ toàn bộ mẫu đang có. `--create-admin` hỏi tên đăng nhập, họ tên và mật khẩu hai lần, không hiện mật khẩu trên terminal tương tác. Không đưa mật khẩu vào tham số lệnh. `--export-content` chỉ ghi đường dẫn mới, từ chối ghi đè file.

Khôi phục bản sao riêng tư đầy đủ (SQL Server cũ hoặc bản xuất Neon tương thích):

```powershell
# Chuỗi kết nối tạm chỉ master để tạo database mới.
$env:ConnectionStrings__DefaultConnection='Server=localhost\SQL2025;Database=master;Integrated Security=true;Encrypt=true;TrustServerCertificate=true'
dotnet run --project VanBan.Api/VanBan.Api.csproj -- --restore-private private/BAN-SAO-RIENG.zip DatabaseMoiChuaTonTai
# Sau khôi phục, chuyển cấu hình sang database mới để đối chiếu.
$env:ConnectionStrings__DefaultConnection='Server=localhost\SQL2025;Database=DatabaseMoiChuaTonTai;Integrated Security=true;Encrypt=true;TrustServerCertificate=true'
dotnet run --project VanBan.Api/VanBan.Api.csproj -- --verify-private private/BAN-SAO-RIENG.zip
```

Chỉ nhận `sqlserver-logical-private-v1` với 12 bảng đầy đủ, bảo toàn ID, băm mật khẩu PBKDF2 và thời gian datetime2. Từ chối database đã tồn tại, database đang cấu hình và database hệ thống. Mọi phiên đăng nhập được thu hồi tại đích; người dùng đăng nhập lại bằng mật khẩu cũ. Sau khi nhập dữ liệu, CLI nhận schema legacy vào baseline EF và áp dụng migration còn chờ. Bảng `__EFMigrationsHistory` không thuộc snapshot nghiệp vụ phiên bản 1. `--verify-private` chỉ đọc, đối chiếu từng dòng/cột (trừ cờ thu hồi phiên theo thiết kế). Nếu restore thất bại sau CREATE DATABASE, database mới có thể còn lại trống hoặc đã nhập; không tự xóa nó hoặc thử ghi đè. Chọn tên mới sau khi chẩn đoán.

Không đưa ZIP riêng tư vào `wwwroot`, frontend, gói công khai hoặc Git. Bản SQL local trước đây có thể cũ hơn Neon hiện đang phục vụ website; cần bản xuất nhất quán mới nhất trước chuyển dữ liệu. Không tự động đổi website đang chạy hoặc đồng bộ hai chiều.

## API

| Đường dẫn | Phương thức | Chức năng |
| --- | --- | --- |
| `/api/health` | GET | Kiểm tra kết nối và đủ 12 bảng; 503 khi chưa sẵn sàng |
| `/api/auth` | GET/POST | Phiên hiện tại; register/login/logout/password |
| `/api/data` | GET/POST | Mẫu công khai, danh mục đơn vị, tùy chọn, bản nháp riêng theo tài khoản |
| `/api/admin` | GET/POST | Quản lý mẫu/phiên bản/thùng rác/thẻ/đơn vị/tài khoản/nhật ký |
| `/api/export` | POST | DOCX A4, Times New Roman 13, khối tiêu đề/bảng/chữ ký/bản sao |
| `/api/ai` | POST | Soạn/rà soát qua OpenAI hoặc Gemini; khóa chỉ dùng cho yêu cầu hiện tại |

`/api/admin` giữ các `kind` cũ, bổ sung `export-content` trả `{saved:true,bundle:{format:1,templates,tags,units}}`, `import-content` nhận `{kind:'import-content',bundle:...}` và trả `{saved:true,inserted,skipped}`. Hai thao tác này chỉ quản trị viên dùng được. Mỗi thay đổi quản trị có kiểm tra quyền tại database, khóa giao dịch và ghi lịch sử/nhật ký theo hành vi gốc. Chỉnh sửa mẫu dùng `expectedVersion`; xung đột trả 400 với yêu cầu tải lại. Khôi phục mẫu/phiên bản luôn ẩn để duyệt trước khi phát hành.

Bộ giới hạn đăng nhập dùng khóa băm tham số đúng kiểu `char(64)` và giao dịch riêng đã commit trước kiểm tra mật khẩu. Nếu SQL Server chọn giao dịch này làm deadlock victim (mã 1205), chỉ giao dịch giới hạn bị rollback mới được thử lại, tối đa 5 lần với khoảng chờ tăng và jitter; không tăng ngưỡng, không đếm hai lần, không thử lại lỗi tùy ý hoặc thao tác quản trị. Log máy chủ chỉ ghi mã SQL khi yêu cầu thất bại, không ghi SQL, dữ liệu tài khoản hoặc chuỗi kết nối.

## Host thực tế

Xem [DEPLOYMENT.md](../DEPLOYMENT.md). HTTPS local: `dotnet dev-certs https --trust`, sau đó `dotnet run --project VanBan.Api/VanBan.Api.csproj --launch-profile https`. Profile `http` chạy HTTP riêng. Launch profile chỉ dùng cho phát triển; IIS cần binding/chứng chỉ riêng.

Publish bằng `dotnet publish VanBan.Api/VanBan.Api.csproj -c Release`. Đặt React `dist` vào `wwwroot` của bản publish; web chỉ phục vụ tài nguyên trong `wwwroot`, không phục vụ file C#/SQL/cấu hình nguồn. Cấu hình `AllowedHosts` bằng hostname thật và `Urls` theo máy chủ/container. Tắt Development trên host thật.

HTTPS trực tiếp: cookie tự thêm Secure. Khi TLS kết thúc ở reverse proxy, cấu hình danh sách IP proxy chính xác `ReverseProxy__KnownProxies__0`, `ReverseProxy__KnownProxies__1`...; proxy phải gửi `X-Forwarded-Proto: https`, giữ Host gốc, và chặn truy cập trực tiếp backend từ bên ngoài. Mặc định bỏ qua forwarded headers; không tin tưởng proxy bất kỳ. Chỉ 1 hop được chấp nhận. Không bật `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` vì biến này có thể mở rộng trust ngoài cấu hình. Origin POST phải trùng nguồn website; Development cho phép thêm đúng localhost/127.0.0.1 cổng 5173 hoặc 4173. Không có CORS wildcard.

## Kiểm chứng và tham khảo

Đã build SDK 10.0.401 (Debug/Release, 0 warning/error), restore bản sao Neon vào database mới và đối chiếu toàn bộ 12 bảng/454 bản ghi (104 mẫu, 4 tài khoản, 3 nháp; 39 phiên bị thu hồi). Kiểm thử HTTP độc lập được agent reviewer thực hiện và báo cáo riêng trong thư mục verification. AI thật chưa được gọi nếu chưa có khóa nhà cung cấp; không phát sinh cuộc gọi trả phí trong kiểm thử.

Đã đối chiếu cách làm với [dotnet/eShop](https://github.com/dotnet/eShop), [dotnet/SqlClient](https://github.com/dotnet/SqlClient) và [Open XML SDK](https://github.com/dotnet/Open-XML-SDK). Hai thư viện sử dụng theo package MIT, không sao chép mã ứng dụng từ các repo tham khảo. Port hành vi dựa trên mã Python gốc của dự án.

Phụ thuộc `System.Security.Cryptography.Pkcs` được ghim trực tiếp 10.0.14 để thay bản 9.0.11 kéo theo từ SqlClient, theo hai advisory chính thức [GHSA-2fmv-rv2c-59x7](https://github.com/dotnet/runtime/security/advisories/GHSA-2fmv-rv2c-59x7) và [GHSA-846f-f764-76mx](https://github.com/dotnet/runtime/security/advisories/GHSA-846f-f764-76mx). `dotnet restore` và `dotnet list package --vulnerable --include-transitive --no-restore` đã chạy với mạng: không có package dễ bị tổn thương theo nguồn NuGet tại thời điểm kiểm tra. Không tắt NuGet audit.


## EF Core sau khi tách project

Chạy tại `backend`, truyền rõ project migration và startup project:

```powershell
dotnet tool restore
dotnet ef migrations list --project VanBan.Infrastructure --startup-project VanBan.Api --no-connect
```

Migration vẫn giữ ID `20261130024621_InitialSchema`, namespace và model snapshot; DbContext cùng migration nằm trong Infrastructure nên EF tự nhận đúng assembly. Không tạo migration mới chỉ vì đổi vị trí source.
