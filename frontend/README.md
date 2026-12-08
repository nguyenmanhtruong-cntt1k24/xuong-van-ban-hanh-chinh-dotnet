# Frontend React

## Cấu hình hiện tại (08/12/2026)

Frontend đã chuyển sang Axios gọi trực tiếp `https://localhost:7225/api`, không dùng proxy Vite. Các mô tả proxy bên dưới là ghi chép cấu hình cũ, được thay thế bởi phần này.

- Chạy `npm.cmd run dev`, mở `http://localhost:5173`. Chạy backend với profile `https` trong Development.
- Đổi địa chỉ bằng `VITE_API_BASE_URL=https://localhost:7225/api` trong `.env.local`, rồi khởi động lại Vite. `API_PROXY_TARGET` không còn được sử dụng.
- Axios dùng `withCredentials`, timeout 90 giây, giữ header tài khoản và xử lý phiên hết hạn; xuất Word nhận Blob. Fetch adapter của Axios giữ khả năng keepalive.
- BE Development cho phép CORS với cookie cho đúng localhost/127.0.0.1 cổng 5173/4173. Cookie HTTPS Development dùng SameSite=None; production giữ Strict. Browser cần tin cậy chứng chỉ BE và cho phép cookie local giữa FE HTTP và BE HTTPS.
- Khi đóng gói FE cùng BE, đặt `VITE_API_BASE_URL=/api` trước khi build. Hosting FE riêng cần cấu hình CORS cho nguồn triển khai tương ứng.

Tham khảo [mã nguồn và tài liệu Axios](https://github.com/axios/axios) về instance, credentials, Blob và fetch adapter; không sao chép mã ngoài.

## Công dụng file

Mã nguồn có ghi chú công dụng ở đầu file. Các file JSON thuần, file sinh tự động và ảnh không chèn comment; tra công dụng tại đây:

| File | Công dụng |
| --- | --- |
| `package.json` | Khai báo thư viện và lệnh dev/typecheck/build/preview; trường description mô tả ngay trong file. |
| `package-lock.json` | npm sinh tự động, khóa chính xác phiên bản và mã kiểm tra dependency để cài nhất quán; không sửa thủ công. |
| `tsconfig.json` | Cấu hình TypeScript: kiểm tra kiểu nghiêm ngặt, JSX của React và phạm vi mã nguồn được kiểm tra. |
| `.env.example` | Mẫu cấu hình đường dẫn API và địa chỉ backend cho Vite proxy. |
| `.gitignore` | Bỏ qua thư viện đã cài, kết quả build và cấu hình riêng khi dùng Git. |
| `api.config.ts` | Địa chỉ backend mặc định, base path và hàm tạo đường dẫn API. |
| `vite.config.ts` | Cấu hình dev server, proxy API, plugin React/Tailwind và build ra dist. |
| `index.html` | Trang HTML gốc để React gắn giao diện vào phần tử root. |
| `src/assets/` | Ảnh/logo và biểu tượng SVG của giao diện; không chèn văn bản vào file ảnh. |

## Tổ chức phương thức gọi API

- `src/api/HttpClient.ts`: transport dùng chung, cookie cùng nguồn, `X-Account-ID`, timeout 90 giây và sự kiện kết thúc phiên. Thông báo xung đột quản trị vẫn được giữ tại form thay vì đăng xuất.
- `src/api/authApi.ts`: `current`, `login`, `register`, `logout`, `changePassword`, `logoutOnPageExit`; logout khi ẩn/đóng trang giữ `keepalive` như trước.
- `src/api/workspaceApi.ts`: tải snapshot và lưu từng khóa trạng thái; hàng đợi lưu tuần tự và cache theo tài khoản vẫn nằm ở `App.tsx`.
- `src/api/adminApi.ts`: các phương thức riêng cho mẫu, lịch sử/khôi phục, thẻ, đơn vị, tài khoản và nhập/xuất thư viện. Component truyền thao tác vào hàm quản lý trạng thái lưu; không tự dựng `kind` hoặc URL.
- `src/api/aiApi.ts` và `src/api/documentExportApi.ts`: yêu cầu AI có kiểu chế độ rõ ràng và xuất Word trả `Blob`.
- `src/utils/ui.ts`: nhãn vai trò, chuẩn hóa tìm kiếm và tải file; tách khỏi lớp HTTP.

## Nhìn thư mục để tìm chức năng

| File/thư mục | Nội dung |
| --- | --- |
| `api.config.ts` | Địa chỉ backend mặc định `https://localhost:7225`, base path `/api`, ví dụ luồng và hàm chuẩn hóa URL dùng chung. |
| `vite.config.ts` | Dev/preview proxy dùng cấu hình trên; đọc ghi đè `API_PROXY_TARGET` ở máy chủ Vite. |
| `src/main.tsx` | Chỉ nạp stylesheet, khởi tạo bộ xử lý ô mẫu và mount App. |
| `src/App.tsx` | Phiên tài khoản, cache, hàng đợi đồng bộ và chọn màn hình. |
| `src/pages/` | `LoginPage.tsx`, `CatalogPage.tsx`, `AdminPage.tsx`: các màn hình chính. |
| `src/components/` | Khung quản trị, thanh tài khoản, dashboard, modal, form mật khẩu, giấy xem trước và trình soạn thảo. |
| `src/api/` | `HttpClient.ts` và các `*Api.ts`: nơi duy nhất giao diện gửi HTTP. |
| `src/types/models.ts` | Kiểu dữ liệu tài khoản, mẫu, bản nháp, block và bộ nhận diện ô mẫu. |
| `src/utils/` | `ui.ts` hỗ trợ UI; `template-fields.js` nhận diện/điền ô mẫu. |
| `src/styles/`, `src/assets/` | Stylesheet và logo hiện có. |

Ví dụ: `pages/LoginPage.tsx` → `api/authApi.ts` → `api/HttpClient.ts` → URL từ `api.config.ts` → proxy trong `vite.config.ts` → ASP.NET Core. Không còn file barrel API tương thích không được sử dụng; file đó được tổ chức lại thành `App.tsx` có trách nhiệm thực tế. Các component không import từ entrypoint `main.tsx`.

Muốn đổi backend tại một chỗ: sửa `DEFAULT_BACKEND_URL` trong `api.config.ts`, hoặc đặt `API_PROXY_TARGET` trong `.env.local` để ghi đè theo máy. Muốn backend `https://localhost:7225`, backend phải thật sự lắng nghe cổng đó và chứng chỉ phải được Node tin cậy. `VITE_API_BASE_URL` chỉ là đường dẫn cùng nguồn của browser, mặc định `/api`; không đưa URL khác nguồn hay bí mật vào biến `VITE_*`.

Component chỉ gọi phương thức theo chức năng; đường dẫn và payload giao thức tập trung trong các module `api/`. Không thay đổi contract của backend.

Nếu esbuild bị giới hạn quyền đọc thư mục cha trên Windows, sau `npm.cmd run typecheck` có thể build bằng `npm.cmd exec vite -- build --configLoader runner`; không cần đổi dependency hoặc cấu hình sản phẩm.

React + TypeScript, Vite và Tailwind CSS. Toàn bộ giao diện render và quản lý trạng thái bằng React; không nhúng ứng dụng DOM cũ. Bộ nhận diện trường thuần JavaScript trong `src/utils/template-fields.js` được tái sử dụng từ dự án để giữ các quy tắc và vị trí UTF-16.

## Chạy

```powershell
npm.cmd ci
npm.cmd run dev
```

Truy cập http://127.0.0.1:5173. Dùng Node.js 24 và chạy backend với profile `https` trước. Vite mặc định chuyển tiếp tới `https://localhost:7225` và dùng kho chứng chỉ hệ điều hành. Nếu backend dùng địa chỉ khác, sửa `DEFAULT_BACKEND_URL` trong `api.config.ts` rồi chạy lại Vite.

```powershell
npm.cmd run typecheck
npm.cmd run build
```

`dist` là đầu ra tĩnh để backend ASP.NET Core phục vụ cùng nguồn. Các lệnh dev/preview chỉ bind loopback. Không để trình duyệt kết nối thẳng SQL Server; cookie và API sử dụng cùng nguồn qua proxy.

## Chức năng

- Đăng ký, đăng nhập, đổi mật khẩu; quyền người dùng/biên tập/quản trị. Giữ hành vi kết thúc phiên khi trang bị ẩn/đóng của bản cũ.
- Tìm mẫu, lọc nhiều thẻ (khớp tất cả), nhiều đơn vị (khớp ít nhất một), vai trò sử dụng và yêu thích. Cơ quan, đơn vị soạn thảo và vai trò được lưu theo tài khoản.
- Điền trường tự nhận diện, tạo bản thảo, giữ các chỉnh sửa trực tiếp, lưu/khôi phục nháp, kiểm tra ô trống, xem bố cục và tải Word.
- AI OpenAI/Gemini: API key chỉ giữ trong state của cửa sổ soạn thảo; không lưu vào localStorage, bản nháp hoặc SQL.
- Quản trị mẫu, phiên bản, khôi phục, thẻ, đơn vị, tài khoản, nhật ký và gói nội dung JSON. Có kiểm tra xung đột phiên bản bằng `expectedVersion`.
- Xác nhận trường điền, giữ nguyên văn bản và đánh dấu đoạn đã chọn bằng nút hoặc Ctrl+B; áp dụng quy tắc tương thích bản cũ.
- Cache/hàng đợi localStorage riêng theo tài khoản; kết nối lại để đồng bộ khi API hoạt động. Không chứa mật khẩu hoặc API key.

## Tham khảo

Đối chiếu cách tích hợp từ [Vite React TypeScript template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) và [Tailwind Vite plugin](https://github.com/tailwindlabs/tailwindcss/tree/main/packages/%40tailwindcss-vite). Mã giao diện được viết cho dự án; không sao chép mã từ các ví dụ bên ngoài. Logo và bộ nhận diện trường lấy từ nguồn hiện có của người dùng.

Tổ chức theo trách nhiệm và import trực tiếp, đối chiếu [bulletproof-react](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md); chỉ tạo nhóm có file thực tế, không thêm framework hoặc dependency để chia thư mục.

Kiểm thử với API giả lập không chứng minh tích hợp SQL/nhà cung cấp AI; cần chạy kiểm thử độc lập với backend và database thử. Không sử dụng database production để ghi dữ liệu kiểm thử.

## Giao diện theo mẫu Trường Đại học Hải Phòng

Frontend tiếp tục dùng React 19 + TypeScript + Vite + Tailwind CSS 4. Bố cục được chuyển từ file `Giao diện Web prompt văn bản hành chính.html` của người dùng sang JSX; không nhúng iframe hoặc chạy script DOM của bản HTML.

- `pages/CatalogPage.tsx`: bộ lọc, tìm kiếm, yêu thích, thông tin tự điền và thao tác với mẫu. Giữ chọn nhiều thẻ/đơn vị; tìm kiếm cả nội dung câu lệnh.
- `components/CatalogLayout.tsx`: thanh nhận diện trường, giới thiệu, hướng dẫn, nguyên tắc và chân trang. Logo PNG và sprite SVG lấy trực tiếp từ mẫu do người dùng cung cấp.
- `components/TemplateDetail.tsx`: ngăn chi tiết bằng native dialog, hai tab câu lệnh/xem trước, chuyển mẫu và sao chép liên kết.
- `components/DocumentComposer.tsx`: ba vùng thông tin/bản thảo/xem trước trên desktop; tab chuyển vùng dưới 1280px. Giữ xử lý trường, biên tập, bản nháp, API AI và xuất Word hiện có.
- `styles/catalog.css`: token và CSS tham chiếu được giới hạn trong `.reference-catalog`; dùng Tailwind `@apply` cho phần tích hợp React. Stylesheet quản trị/đăng nhập hiện có vẫn nằm trong `styles/legacy`.

Màu xanh Hải Phòng, trắng và vàng; font Barlow Condensed, Be Vietnam Pro, JetBrains Mono và Tinos. Chế độ sáng/tối được ghi nhớ riêng cho giao diện React. Tài khoản, đổi mật khẩu và lối vào quản trị nằm trong menu ở thanh tiện ích. Dữ liệu thư viện vẫn lấy qua API hiện có, không thay bằng JSON hardcode từ mẫu HTML.

Tham khảo cách phân chia trách nhiệm từ [bulletproof-react](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md); không sao chép mã của dự án ngoài. Không thay backend, cấu hình API, dependency hoặc database.

Bằng chứng kiểm tra giao diện và kịch bản API giả lập: `outputs/ui-react-20261201` ở thư mục gốc workspace. Lưu ý: kiểm thử UI giả lập không chứng minh tích hợp database/AI/xuất Word thật.

## Kết nối API từ máy local

Chạy lệnh trong thư mục `frontend`. Browser gửi `/api/*` cùng nguồn tới Vite; dev và preview chuyển tiếp sang `https://localhost:7225/api/*`. Proxy đặt Host theo API, chỉ chuyển Origin hợp lệ của trang loopback sang Origin của API; giữ kiểm tra chứng chỉ TLS. Cookie được bỏ Domain và Secure tại proxy local để dùng được trên HTTP loopback; HttpOnly và SameSite Strict/Lax được giữ; SameSite=None chuyển thành Lax trên HTTP local để browser chấp nhận. Cookie có tiền tố __Secure-/__Host- cần local HTTPS tương ứng. Không mở Vite ra mạng công cộng.

`.env.local` hoặc biến môi trường `API_PROXY_TARGET` có thể ghi đè mặc định. Nếu đang có cấu hình cũ trỏ 5080, đổi thành `API_PROXY_TARGET=https://localhost:7225` rồi khởi động lại Vite. `VITE_API_BASE_URL` giữ `/api`. `npm.cmd run preview` cũng có proxy; khi đưa `dist` lên hosting riêng phải cấu hình reverse proxy `/api` tương ứng, vì file build tĩnh không chứa proxy Vite.

Đăng ký hiện dùng `POST /api/auth` với JSON `{ action: "register", username, password, name }`. Các endpoint còn lại giữ contract của backend trong repo. Cần API được triển khai đúng contract này; đổi địa chỉ không tự làm API khác tương thích. Lỗi chứng chỉ phải sửa ở máy chủ API, không tắt kiểm tra TLS.

Tham khảo cấu hình proxy trong [mã nguồn Vite](https://github.com/vitejs/vite/blob/main/docs/config/server-options.md); chỉ đối chiếu ý tưởng, không sao chép mã ngoài.


Kiểm tra ngày 05/12/2026: kết nối thật đang bị chặn bởi chứng chỉ không khớp hostname; chẩn đoán chỉ đọc bỏ kiểm tra TLS cho thấy IIS trả 302 dò cookie rồi 404 cho /api/auth. Các đường dẫn tài liệu Swagger/OpenAPI và /api/health cũng 404. Chưa xác minh được contract hoặc đăng ký thật; không dùng cấu hình bỏ kiểm tra TLS để chạy ứng dụng.


## Triển khai production cùng BE
Xem [DEPLOYMENT.md](../DEPLOYMENT.md). File `.env.production` đặt `/api` cùng domain website. Chạy `publish.ps1` ở gốc repo để đóng gói FE vào `wwwroot` của BE; `API_PROXY_TARGET` chỉ dùng cho dev/preview.
