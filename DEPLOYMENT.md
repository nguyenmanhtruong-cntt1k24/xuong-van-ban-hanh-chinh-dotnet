# Cấu hình FE và BE

## Cấu trúc

Backend gồm `VanBan.Core`, `VanBan.Infrastructure`, `VanBan.Api` theo [ARCHITECTURE.md](ARCHITECTURE.md). `VanBan.Api/Program.cs` là composition root đăng ký dịch vụ. Frontend giữ luồng `pages/components → api/HttpClient`. Khi publish, ba assembly được đóng gói chung trong một ứng dụng.

## Chạy HTTPS tại máy

Trong `backend`:

```powershell
dotnet dev-certs https --trust
dotnet run --project VanBan.Api/VanBan.Api.csproj --launch-profile https
```

Backend nghe `https://localhost:7223` và `http://localhost:5080`. Profile `http` dùng riêng khi cần HTTP local. `launchSettings.json` chỉ dùng khi phát triển, không điều khiển IIS hoặc bản publish.

FE local mặc định proxy tới `https://api.mau.dhhp.edu.vn`. Muốn thử BE local HTTPS, đặt `API_PROXY_TARGET=https://localhost:7223` trong `frontend/.env.local`, khởi động lại Vite. Node cần tin cậy CA của chứng chỉ local (có thể dùng `NODE_EXTRA_CA_CERTS` trỏ tới chứng chỉ CA PEM đã xuất). Không đặt `secure:false` hoặc tắt kiểm tra TLS.

## Đóng gói production cùng website

Tại thư mục chứa file này, sau khi cài dependency frontend:

```powershell
.\publish.ps1
```

Kết quả trong `artifacts/site`: backend publish và React trong `wwwroot`. Script từ chối thư mục đích đã tồn tại; chọn `-OutputPath` mới khi đóng gói lần tiếp theo. Không dùng `vite dev` hay `vite preview` làm server production.

FE production sử dụng `/api`, ví dụ mở `https://ten-mien-that/` thì đăng nhập gọi `https://ten-mien-that/api/auth`. Đây là URL HTTP tương đối theo domain website, không phải đường dẫn file trên máy FE. `API_PROXY_TARGET` chỉ có tác dụng trong Vite dev/preview; đổi biến đó không cấu hình reverse proxy cho bản `dist`.

## IIS

1. Cài .NET 10 Hosting Bundle. Publish toàn bộ `artifacts/site`, bao gồm `web.config` do Web SDK sinh. Physical path trỏ tới thư mục publish, không trỏ vào source hoặc riêng `frontend/dist`.
2. Application Pool đặt `No Managed Code`. Cấu hình biến môi trường `ConnectionStrings__DefaultConnection` và `ASPNETCORE_ENVIRONMENT=Production` theo máy chủ.
3. Thêm binding HTTPS cổng 443 đúng hostname, SNI và chứng chỉ hợp lệ cho hostname đó; bật chuyển HTTP sang HTTPS tại IIS. `AllowedHosts` trong ứng dụng đã là `"*"`; mục này không thay thế binding IIS, chứng chỉ TLS hoặc CORS.
4. Kiểm tra `https://ten-mien-that/api/health` và `/api/auth`, sau đó mở FE và kiểm tra Network trong trình duyệt. Health có thể trả 503 nếu database/schema chưa sẵn sàng.

Nếu FE phải ở domain riêng, cần reverse proxy `/api` trên domain FE về BE, giữ cookie và chuyển Origin theo nguồn BE có kiểm soát. Bản cấu hình này triển khai cùng nguồn để giữ cơ chế cookie/kiểm tra Origin hiện tại.

## Kestrel HTTPS trực tiếp (không qua IIS)

```powershell
$env:ASPNETCORE_ENVIRONMENT='Production'
$env:ASPNETCORE_URLS='https://0.0.0.0:7223'
$env:Kestrel__Certificates__Default__Path='C:\certificates\site.pfx'
# Truyền Kestrel__Certificates__Default__Password qua kho bí mật hoặc môi trường chạy.
dotnet .\VanBan.Api.dll
```

Chứng chỉ production phải hợp lệ với hostname. Nếu TLS kết thúc ở reverse proxy khác, làm theo mục reverse proxy trong `backend/README.md`; chỉ tin IP proxy cụ thể và chuyển `X-Forwarded-Proto` trước xử lý Origin/cookie.

## Tham khảo

- [Microsoft: Kestrel endpoints](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/servers/kestrel/endpoints?view=aspnetcore-10.0): endpoint, chứng chỉ và launch profile.
- [Microsoft: IIS hosting](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/?view=aspnetcore-10.0): Hosting Bundle và cấu hình triển khai.
- [dotnet/eShop](https://github.com/dotnet/eShop): đối chiếu tổ chức ứng dụng .NET theo trách nhiệm; không sao chép mã hoặc đưa kiến trúc microservice vào dự án này.

- [Microsoft: tổ chức code theo Clean Architecture](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures#organizing-code-in-clean-architecture).
- [eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb): đối chiếu project reference Core/Infrastructure; không sao chép mã.
