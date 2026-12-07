# Cấu trúc code

Backend tổ chức theo mục **Organizing code in Clean Architecture** của [Microsoft Learn](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures#organizing-code-in-clean-architecture). Đã đối chiếu project reference trong [eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb/tree/main/src); không sao chép mã nguồn.

```text
frontend/                         React + TypeScript
backend/
  VanBan.sln
  VanBan.Core/                    Class library .NET thuần
    Entities/                     Mô hình nghiệp vụ
    Repositories/                 Hợp đồng truy cập dữ liệu và transaction
    Services/                     Use case và interface dịch vụ
    Contracts/                    Request/result/DTO cụ thể theo chức năng
    Errors/                       BusinessError và BusinessException thuần nghiệp vụ
    Ports/                        Interface AI/readiness bên ngoài
    Domain/
      Identity/                   Auth, AccountManagement: tài khoản, phiên, phân quyền
      Documents/                  Storage, TemplateManagement: dữ liệu và phiên bản mẫu
      Catalog/                    CatalogManagement, TagMembership: thẻ và đơn vị
      Content/                    Bundle: kiểm tra/nhập/xuất nội dung
      Administration/             Management điều phối, AdministrationQueries, AdministrationAudit
    Serialization/JsonData.cs     Kiểm tra/định dạng JSON
  VanBan.Infrastructure/          Triển khai các interface trong Core
    Data/, Migrations/            EF Core và kiểm tra schema
    Repositories/                 SQL repositories và unit of work
    Db.cs, Maintenance.cs          SQL transaction và CLI ngoại tuyến
    AiCompletionClient.cs         HTTP đến OpenAI/Gemini
    WordExport.cs                 Open XML
  VanBan.Api/                     ASP.NET Core host
    Controllers/                  Route HTTP và đọc body
    HttpRequestContext.cs         Adapter cookie/header/IP và ghi cookie
    TunnelOptions.cs              Kiểm tra tunnel, giới hạn nguồn/IP
    Program.cs                    Composition root, middleware và route
    appsettings.json
  database/                       Schema legacy, nội dung seed công khai
  deploy/Dockerfile
tests/
  VanBan.ArchitectureChecks/      Harness kiểm tra không cần database
```

Hướng tham chiếu lúc biên dịch:

```text
Api ──────────→ Core
Infrastructure → Core
Api ──────────→ Infrastructure (đăng ký DI/CLI tại Program.cs)
```

Core không có package hoặc framework reference ASP.NET, EF, SqlClient hay Open XML. Controller chuyển dữ kiện HTTP thành `RequestContext`, sau đó gọi interface dịch vụ Core. Core thực thi quy tắc và gọi interface repository/AI/Word; Infrastructure thực hiện I/O. `Program.cs` nối các interface với implementation và giữ ánh xạ lỗi SQL sang HTTP như trước.

Các helper `Auth`, `Storage`, `Management`, `Bundle`, `TagMembership` thuộc namespace `VanBan.Domain`; DTO thuộc `VanBan.Contracts`, lỗi thuộc `VanBan.Errors`, interface dịch vụ ngoài thuộc `VanBan.Ports`. Các namespace repository/entity/EF hiện có vẫn được giữ. Namespace migration, migration ID và mapping 12 bảng không đổi. Migrations đi cùng DbContext trong assembly Infrastructure; thay vị trí project không yêu cầu migrate database.

Core trả `BusinessError` và `AuthenticationOutcome`, không chứa mã HTTP. `BusinessErrorHttp` và controller trong Api ánh xạ thành HTTP 400/401/403/429/503 và 200/201. Request/result của dịch vụ được định kiểu; controller đọc JSON qua mapper dùng cùng quy tắc string/number/boolean cũ. DTO không ép chuỗi số thành số hoặc chuỗi boolean thành boolean; kiểm tra quản trị vẫn diễn ra sau xác thực/phân quyền.

JSON mở được giữ cho nội dung mẫu, bản nháp và block xuất Word. Metadata lịch sử dùng `TemplateHistoryVersion`; vỏ gói nội dung dùng `ContentBundle`/`ContentBundleTemplate`; kết quả nhập dùng `ContentImportResult`. Phần `Item` bên trong vẫn là JSON để giữ nội dung mở. Bộ đọc bundle kiểm tra JSON gốc trước khi ánh xạ DTO, phân biệt `units` bị thiếu với `units: []`. `RequestContext` nằm trong `Contracts/`.

`Management.Update` điều phối theo nhóm thao tác, trả `AdministrationResult` trực tiếp. `AccountManagement` và `CatalogManagement` nhận metadata định kiểu, kiểm tra scalar sau phân quyền; `TemplateManagement` giữ patch JSON để bảo toàn quy tắc nội dung và optimistic version. `AdministrationQueries` đọc snapshot; `AdministrationAudit` ghi phiên bản/nhật ký. Service vẫn sở hữu giao dịch và chỉ commit khi thành công. `AdministrationResult.Id` giữ kiểu JSON string cho mẫu và number cho tài khoản/đơn vị. Các field kết quả không áp dụng được bỏ khỏi JSON; mọi nhánh quản trị vẫn có `saved: true`.

Các file helper đã được di chuyển vào thư mục theo trách nhiệm, giữ namespace `VanBan.Domain` để tránh đổi các điểm gọi ngoài phạm vi. Mapping đường dẫn được lưu trong `verification/core-cleanup-moves.json`; không xóa file nguồn. `Services/ExternalServices.cs` còn interface Word. Không bổ sung project/layer hoặc thư viện production.

Frontend giữ API `/api/auth`, `/api/data`, `/api/admin`, `/api/export`, `/api/ai`, `/api/health`. Cơ chế cookie `xuong_phien`, `X-Account-ID`, SameSite/HttpOnly/Secure, Origin và tunnel giữ hành vi hiện có. Không chuyển React sang MVC/Razor chỉ vì tài liệu có ví dụ UI MVC.

Ứng dụng vẫn triển khai chung một đơn vị. Từ gốc repo:

```powershell
dotnet build backend/VanBan.sln
dotnet run --project backend/VanBan.Api --launch-profile http
dotnet run --project tests/VanBan.ArchitectureChecks
```

CLI dùng cùng startup project, ví dụ từ `backend`: `dotnet run --project VanBan.Api -- --migrate`. Đường dẫn file truyền cho CLI là đường dẫn của người vận hành; nên dùng đường dẫn tuyệt đối. Lệnh này thay đổi schema nên chỉ chạy khi thực sự cần trên database đã chuẩn bị.

`publish.ps1` và Dockerfile đã trỏ vào startup project mới; kết quả vẫn là `VanBan.Api.dll` cùng Core/Infrastructure và React trong `wwwroot`. Bản sao source trước khi sắp xếp nằm ở thư mục `source-backup-clean-architecture-complete` bên cạnh repo; bản copy cache thất bại trước đó được giữ nguyên, không phải bản dùng đối chiếu.
