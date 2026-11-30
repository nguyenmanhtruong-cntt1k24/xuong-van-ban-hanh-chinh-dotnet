# Cấu trúc mã nguồn

## Backend ASP.NET Core

Luồng xử lý: `Controller → IService/Service → nghiệp vụ → IRepository/Repository → Entity/DbContext → SQL Server`.

Các lớp được phân chia theo trách nhiệm trong một project ASP.NET Core; không cần tạo microservices hoặc nhiều database. Controller nhận interface Service qua constructor; Service nhận interface Unit of Work/Repository; các Repository đều ở namespace `VanBan.Repositories`.

| Vị trí | Trách nhiệm |
| --- | --- |
| `backend/Program.cs` | Đăng ký dependency injection, cấu hình host, middleware lỗi/bảo vệ API, lệnh maintenance và SPA fallback. |
| `backend/Controllers/` | Sáu controller cho health, auth, data, admin, export và AI; đọc request, đặt cookie, trả JSON hoặc DOCX. |
| `backend/Controllers/ApiRequestBody.cs` | Đọc JSON object với giới hạn 2 MB, giữ nguyên thông báo lỗi của API cũ. |
| `backend/Services/I*Service.cs` | Interface cho Authentication, Workspace, Administration, Health, AI và DocumentExport. Controller và các Service liên quan chỉ phụ thuộc contract này. |
| `backend/Services/*Service.cs` | Hiện thực interface, điều phối từng thao tác và commit transaction sau khi nghiệp vụ hoàn tất. AI và DOCX xác thực trước khi thực hiện. |
| `backend/Auth.cs` | Nghiệp vụ tài khoản, mật khẩu, phiên đăng nhập và kiểm tra quyền; gọi repository qua interface. |
| `backend/Storage.cs` | Kiểm tra dữ liệu bản nháp, thiết lập, danh mục công khai và trường đánh dấu. |
| `backend/Management.cs` | Nghiệp vụ quản trị mẫu, phiên bản, thẻ, đơn vị, tài khoản và audit. |
| `backend/Bundle.cs` | Kiểm tra và xử lý gói nhập/xuất nội dung công khai; dùng chung cho HTTP và CLI. |
| `backend/Repositories/I*Repository.cs` | Các phương thức persistence có tên theo mục đích: Accounts, Templates, Catalog, State, Audit, LoginThrottle. Không nhận SQL từ tầng nghiệp vụ. |
| `backend/Repositories/Sql*Repository.cs` | Đọc Entity có kiểu bằng EF Core, trả Entity/scalar thay cho mảng cột không tên; giữ SQL có tham số và lock hint cho thao tác ghi/khóa quan trọng. |
| `backend/Repositories/IUnitOfWork.cs` | Interface transaction dùng chung và factory mở transaction cho mỗi thao tác. |
| `backend/Db.cs` | Hiện thực Unit of Work, giữ kết nối/transaction Serializable dùng chung giữa SqlClient và EF Core; helper SQL mức thấp dùng bởi repository và CLI bảo trì. |
| `backend/Entities/` | 12 Entity tiếng Anh, gồm UserAccount, LoginSession, DocumentTemplate, TemplateVersion, DocumentDraft, UserSetting, BrowserProfile, Tag, OrganizationalUnit, AuditEntry, LoginAttempt và ApplicationUpgrade. |
| `backend/Data/ApplicationDbContext.cs` | DbSet và ánh xạ Entity/property tới bảng/cột hiện hữu; cấu hình PK/FK, kiểu dữ liệu, unique, default và CHECK. |
| `backend/Migrations/` | InitialSchema, Designer và model snapshot được sinh bằng EF CLI; dùng để quản lý thay đổi schema. |
| `backend/Data/SchemaMigrator.cs`, `LegacySchemaValidator.cs` | Chỉ chạy qua CLI chủ động; kiểm tra schema legacy trước khi ghi baseline EF. |
| `backend/Data/SqlServerConfiguration.cs` | Đọc/kiểm tra DefaultConnection dùng chung cho API, migration và công cụ. |

Mỗi lần `IUnitOfWorkFactory.Create()` tạo một kết nối và transaction riêng. Các repository trong cùng Unit of Work chia sẻ transaction, nên cập nhật mẫu, lịch sử, audit và thay đổi danh mục vẫn commit hoặc rollback cùng nhau. Dispose khi chưa commit sẽ rollback qua SqlTransaction. Không đăng ký một kết nối SQL dùng chung cho nhiều request.

EF Core đọc Entity bằng `AsNoTracking()` và dùng `Database.UseTransaction` với SqlTransaction hiện có. Vì thao tác ghi được thực hiện bằng SQL, mỗi lần đọc Entity đều lấy dữ liệu mới trong cùng transaction, tránh trả Entity cũ từ change tracker. Entity chứa password hash không được trả trực tiếp qua HTTP; phần công khai tiếp tục dùng `Account.Public()`.

Tên class, property, interface và phương thức dùng tiếng Anh. Tên bảng/cột vật lý legacy và giá trị vai trò/API được ánh xạ/giữ để bảo toàn dữ liệu; `yc.md` không yêu cầu đổi tên bảng hoặc đổi hợp đồng frontend. Namespace Repository là `VanBan.Repositories`.

Giới hạn đăng nhập có transaction riêng trước transaction nghiệp vụ. `SqlLoginThrottleRepository` giữ tham số khóa `char(64)` và chỉ thử lại lỗi deadlock SQL 1205 tối đa năm lần bằng transaction mới; không thử lại lỗi quyền hoặc lỗi validation.

Các route và hợp đồng FE giữ nguyên:

| Route | Phương thức | Controller |
| --- | --- | --- |
| `/api/health` | GET | HealthController |
| `/api/auth` | GET, POST | AuthenticationController |
| `/api/data` | GET, PUT; POST tương thích client cũ | WorkspaceController |
| `/api/admin` | GET, POST, PUT, DELETE | AdministrationController |
| `/api/export` | POST | DocumentExportController |
| `/api/ai` | POST | AiController |

Controller dùng bộ đọc JSON hiện có thay cho model binding tự động, để body rỗng, JSON lỗi hoặc JSON không phải object tiếp tục trả `{ "error": "..." }` qua middleware. Middleware vẫn kiểm tra origin, tunnel guard, content type, giới hạn dữ liệu và gắn `no-store`/`nosniff`. Cookie phiên và header `X-Account-ID` giữ nguyên.

CLI `--initialize`, `--create-admin`, `--import-content`, `--export-content`, `--restore-private`, `--verify-private` được giữ; bổ sung `--migrate`, với `--initialize` là bí danh. Web không chạy migration khi khởi động. Các thao tác phục hồi/đối chiếu schema cần SQL mức thấp vẫn ở `Maintenance.cs`; đây là công cụ ngoại tuyến, không phải API nghiệp vụ. Chi tiết chạy và cấu hình ở [DATABASE.md](DATABASE.md).

### Thêm hoặc sửa chức năng

1. Thêm phương thức có tên cụ thể vào interface repository nếu cần dữ liệu mới.
2. Cập nhật Entity/mapping và tạo EF migration nếu schema thay đổi. Viết truy vấn Entity hoặc SQL có tham số trong implementation `Sql*Repository`; giữ các thao tác liên quan trong cùng Unit of Work.
3. Thực hiện validation và phân quyền trong nghiệp vụ, điều phối commit ở application service.
4. Controller chỉ xử lý giao thức HTTP. Không truy vấn SQL từ controller hoặc application service.
5. Build bằng `dotnet build -c Release --no-restore` trong `backend`; chạy kiểm thử HTTP trên database QA riêng trước khi bàn giao.

Tham khảo ý tưởng phân tách interface và infrastructure từ [dotnet-architecture/eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb) và [dotnet/eShop](https://github.com/dotnet/eShop/blob/main/src/Ordering.Infrastructure/OrderingContext.cs), cùng [tài liệu kiến trúc Microsoft](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures). Không sao chép mã. EF Core SQL Server/Design 10.0.14 được thêm để đáp ứng Entity/DbContext/Migration, tiếp tục giữ SQL lock/transaction hiện có.

### Đối chiếu yêu cầu của thầy

| Yêu cầu trong `yc.md` | Mã nguồn/tài liệu đáp ứng |
| --- | --- |
| C# .NET 10, React TypeScript Tailwind, SQL Server | `backend/VanBan.Api.csproj`, `frontend/package.json`, `Data/ApplicationDbContext.cs`. |
| Phân lớp, Repository Pattern, Controller cho frontend gọi API | `Controllers/`, `Services/`, `Repositories/` và đăng ký DI trong `Program.cs`. |
| IRepository và Repository | `IAccountsRepository`/`SqlAccountsRepository`, cùng Templates, Catalog, State, Audit và LoginThrottle; namespace `VanBan.Repositories`. |
| IService và Service | Sáu `I*Service` và implementation tương ứng; Controller inject interface. |
| Entity và Migration theo tài liệu Microsoft | `Entities/`, `Data/ApplicationDbContext.cs`, `Migrations/`, `Data/SchemaMigrator.cs`. |
| Đặt tên English | Tên C# class/property/interface/method tiếng Anh; explicit mapping giữ dữ liệu vật lý cũ. |
| Làm rõ DefaultConnection | `DATABASE.md`, `Data/SqlServerConfiguration.cs`, `appsettings.Example.json`. |
| Source để review | Source ở `migration-dotnet`; việc push GitHub/triển khai cần thực hiện riêng theo yêu cầu gửi code. |

## Frontend React/TypeScript

Luồng gọi: `Component → phương thức API theo chức năng → HTTP client → Controller`.

`main.tsx` chỉ nạp tài nguyên và mount `App.tsx`. `App.tsx` quản lý phiên/hàng đợi đồng bộ; `pages/` chứa LoginPage, CatalogPage, AdminPage; `components/` chứa các khối giao diện dùng lại, form mật khẩu và trình soạn thảo. `types/models.ts` chứa kiểu dùng chung, `utils/` chứa helper và bộ nhận diện ô mẫu, `styles/` chứa CSS hiện có, `assets/` chứa logo. Mỗi nhóm có file đang được sử dụng; không thêm thư mục scaffold. Modal/Paper được import trực tiếp từ components, không import từ entrypoint và không tạo vòng phụ thuộc qua main.

`frontend/api.config.ts` là nơi xem địa chỉ ASP.NET Core mặc định `DEFAULT_BACKEND_URL=http://127.0.0.1:5080` và base path `/api`. Vite dùng hằng mặc định thật, cho phép ghi đè bằng `API_PROXY_TARGET`; HTTP client dùng hàm ghép base path từ cùng file. Cấu hình chung không đọc môi trường ở top-level, nên được dùng an toàn trong Node/Vite và browser. Hằng target không được dùng phía browser và được loại khỏi bundle; không đặt bí mật trong file này.

| Vị trí | Trách nhiệm |
| --- | --- |
| `frontend/api.config.ts` | Một nơi ghép API base URL cùng nguồn từ `VITE_API_BASE_URL`. |
| `frontend/src/api/HttpClient.ts` | Transport chung: JSON, cookie, header tài khoản, timeout và lỗi phiên. |
| `frontend/src/api/authApi.ts` | Đọc phiên, đăng nhập, đăng ký, đổi mật khẩu, đăng xuất và logout keepalive. |
| `frontend/src/api/workspaceApi.ts` | Đọc dữ liệu, lưu bản nháp, thiết lập và hồ sơ. |
| `frontend/src/api/adminApi.ts` | Quản trị mẫu, lịch sử, thẻ, đơn vị, tài khoản và nhập/xuất nội dung. |
| `frontend/src/api/aiApi.ts` | Soạn và rà soát bằng AI. |
| `frontend/src/api/documentExportApi.ts` | Xuất và tải tài liệu DOCX. |
| `frontend/src/utils/ui.ts` | Helper giao diện: chuẩn hóa tìm kiếm, nhãn vai trò và cấp xử lý. |

Component gọi các phương thức như `authApi.login`, `adminApi.updateTemplate`; route và payload giao thức nằm trong module API. Khi bổ sung thao tác, khai báo input/output tại module chức năng trước rồi gọi từ component. Giữ hàng đợi lưu hiện có trong giao diện, để việc tách transport không làm thay đổi thứ tự lưu.

### Cấu hình địa chỉ và phương thức HTTP

Sao chép `frontend/.env.example` thành `frontend/.env.local`, đặt `API_PROXY_TARGET=http://127.0.0.1:5080` theo địa chỉ backend thực tế rồi khởi động lại Vite. Nếu backend thực sự chạy HTTPS cổng 7223 với chứng chỉ được Node tin cậy, dùng `API_PROXY_TARGET=https://localhost:7223`. Đây là ví dụ cấu hình, không phải cổng backend đã được bật sẵn. Không tắt kiểm tra chứng chỉ.

`VITE_API_BASE_URL=/api` là base URL phía trình duyệt; toàn bộ module API và logout keepalive dùng cấu hình này. `API_PROXY_TARGET` chỉ dùng phía máy chủ Vite, không đưa vào bundle. Browser gọi cùng nguồn website, Vite dev/preview chuyển tiếp đến backend qua `vite.config.ts`, giữ cookie và kiểm tra Origin hiện có. Khi triển khai bản build, reverse proxy phải chuyển tiếp base path tương ứng tới backend `/api`; Vite proxy không đi theo file tĩnh. Backend không bật CORS cho truy cập khác nguồn, vì vậy không đặt URL backend tuyệt đối vào `VITE_API_BASE_URL`. Mặc định production cùng nguồn không cần biến môi trường.

| HTTP | Module/thao tác sử dụng |
| --- | --- |
| GET | `authApi.current`, `workspaceApi.snapshot`, `adminApi.snapshot`. |
| POST | Đăng nhập/đăng ký/đổi mật khẩu/đăng xuất, tạo mới/nhân bản/nhập/ghép thẻ, history/export-content, AI, DOCX. |
| PUT | `workspaceApi.saveState`; cập nhật/khôi phục mẫu, đổi tên thẻ/đơn vị, sửa tài khoản/trạng thái. |
| DELETE | Xóa mẫu, thẻ, đơn vị và tài khoản trong `adminApi`. Payload JSON giữ `kind`, `id`, `expectedVersion` nếu có. |

`http.get/post/put/delete` trong `HttpClient.ts` thể hiện rõ phương thức; `send` trả Response cho DOCX/keepalive. Controller admin chỉ cho phép các `kind` cập nhật tương ứng với PUT và các `kind` xóa tương ứng với DELETE. POST cũ vẫn được giữ cho client trước; phân quyền/transaction/version tiếp tục qua service hiện có. Middleware và proxy Vercel source kiểm tra Origin, JSON, kích thước cho cả POST/PUT/DELETE. Khi cập nhật runtime phải đưa cả FE, BE và proxy mới cùng nhau; lượt sửa source này không tự deploy.

Đối chiếu cách tách cấu hình và API theo chức năng với [bulletproof-react](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), giữ cấu trúc Controller/Service/Repository đã đối chiếu với [dotnet/eShop](https://github.com/dotnet/eShop). Chỉ tham khảo ý tưởng, không sao chép mã hoặc thêm framework.
