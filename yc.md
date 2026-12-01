# Yêu cầu của thầy và người dùng

Tổng hợp từ các tin nhắn và ảnh đã cung cấp. Các mục dưới đây là yêu cầu, không phải xác nhận đã triển khai xong.

## 1. Yêu cầu công nghệ ban đầu

1. Backend chuyển sang C# .NET 10.0.
2. Frontend dùng React, TypeScript và Tailwind CSS.
3. Database dùng SQL Server.

## 2. Yêu cầu gửi source để review

- Gửi source code để thầy review.

## 3. Yêu cầu cấu trúc backend lần trước

- Khi tạo framework cho BE đã có phân chia cấu trúc; cần xem lại cách tổ chức backend.
- BE cần theo Repository Pattern để dễ quản lý.
- Cần có Controller để frontend gọi API.
- Sửa lại backend theo các ý trên.

Lưu ý: Trong ảnh này thầy không ghi trực tiếp cụm “kiến trúc 3 lớp”. Controller → Service → Repository là cách tổ chức đã được trao đổi để đáp ứng hướng yêu cầu này.

## 4. Yêu cầu mới sau khi thầy review lại

Nội dung theo ảnh mới:

1. “e cần lên trang microsoft để đọc lại cấu trúc, sẽ có IRepository, Repository, IService, Service, Entity, Migration”
2. “Đặt tên bằng English, namespace VanBan.Repositories;”
3. “Phần chuỗi DefaultConnection thầy chưa hiểu cách kết nối với DB cho lắm”

Các việc cần đáp ứng:

- Tham khảo tài liệu Microsoft về cấu trúc backend; tổ chức rõ IRepository, Repository, IService, Service, Entity và Migration.
- Đặt tên bằng tiếng Anh; lưu ý namespace `VanBan.Repositories` theo góp ý của thầy.
- Làm rõ cấu hình `DefaultConnection` và cách ứng dụng dùng chuỗi kết nối này để kết nối database.

Lưu ý: Ảnh mới không ghi trực tiếp “DbContext” hoặc “EF Core”; cần phân biệt các lựa chọn triển khai đó với nguyên văn yêu cầu của thầy.

## 5. Yêu cầu frontend và API của thầy

Nội dung theo ảnh đã cung cấp:

- “e cấu trúc lại cho rõ ràng, file ts để chứa api”
- “chia rõ các phương thức post, get, put, delete”
  Các việc cần đáp ứng:

- Tổ chức frontend rõ ràng, tách phần gọi API vào các file TypeScript.
- Có cấu hình địa chỉ backend dễ tìm và dễ hiểu; người đọc nhìn thấy URL cụ thể và biết cấu hình được sử dụng ở đâu.
- Thể hiện rõ GET, POST, PUT, DELETE trong phần gọi API và bảo đảm backend hỗ trợ các phương thức thực sự sử dụng.
- Sau khi sửa xong, đẩy source đã cập nhật lên GitHub.
- Địa chỉ `https://localhost:7223` trong ảnh là ví dụ; cấu hình cần trỏ đến địa chỉ backend thực tế.

Lưu ý: Thầy chưa chỉ định một kiểu kiến trúc frontend cụ thể. Chia theo loại file/trách nhiệm là phương án người dùng đã chọn trong trao đổi sau đó.

## 6. Yêu cầu của người dùng về cách tổ chức và trình bày code

Trọng tâm người dùng đã nhấn mạnh:

> “mình ko cần file thừa mình cần là khi ngkhac nhìn vào code phải thấy đc nó lmj chứ ko như file config ngkhac nhìn vào ko hiểu tác dụng của no”

Các yêu cầu đã thống nhất:

- Thực hiện tổ chức frontend theo loại file/trách nhiệm, không chỉ đưa ra đề xuất.
- Tên file, tên hàm, vị trí thư mục và chú thích phải giúp người đọc biết code làm gì, dùng ở đâu và có tác dụng gì.
- Trình bày code dễ đọc, xuống dòng và định dạng rõ ràng; không chỉ đổi tên hoặc chuyển thư mục trong khi code vẫn khó hiểu.
- Chỉ giữ những file và thư mục có nhiệm vụ thực tế. Không tạo thư mục rỗng, file trung gian hoặc lớp bọc không cần thiết để làm cấu trúc trông đầy đủ.
- Không bắt buộc gom cấu hình và gọi API vào cùng một file. Có thể giữ riêng nếu trách nhiệm và luồng sử dụng được thể hiện rõ; cấu hình phải được dùng thật, không chỉ có để minh họa.
- File cấu hình cần cho thấy trực tiếp địa chỉ backend mặc định, giải thích đường dẫn API phía frontend và cách chuyển tiếp đến backend.
- Phân biệt rõ file cấu hình URL với file thực sự gửi yêu cầu HTTP; người đọc có thể lần theo từ màn hình → API nghiệp vụ → HTTP client → backend.
- Các module API cần có tên theo chức năng như xác thực, dữ liệu làm việc, quản trị, AI và xuất tài liệu; thể hiện rõ phương thức HTTP.
- Chú thích giải thích trách nhiệm và các đoạn xử lý khó hiểu bằng tiếng Việt; giữ tên kỹ thuật/định danh bằng tiếng Anh theo yêu cầu đặt tên.

Cấu trúc đã chọn để đáp ứng yêu cầu (tên cụ thể có thể thay đổi nếu vẫn rõ trách nhiệm):

```text
frontend/
├── api.config.ts     # Địa chỉ backend và cấu hình đường dẫn API
├── vite.config.ts    # Cấu hình chạy và chuyển tiếp API
└── src/
    ├── main.tsx      # Khởi động ứng dụng
    ├── App.tsx       # Điều phối ứng dụng
    ├── pages/        # Các màn hình
    ├── components/   # Các thành phần giao diện
    ├── api/          # HTTP client và API theo chức năng
    ├── types/        # Kiểu dữ liệu TypeScript
    ├── utils/        # Hàm tiện ích
    ├── styles/       # CSS
    └── assets/       # Hình ảnh và tài nguyên tĩnh
```

Không bắt buộc có `hooks/` hay thêm thư mục khác khi chưa có nhu cầu thực tế. Cây thư mục là cách triển khai đã thống nhất với người dùng, không phải nguyên văn yêu cầu của thầy.

## 7. Quy tắc làm việc người dùng đã cung cấp

- Luôn giao tiếp bằng tiếng Việt, trừ khi người dùng yêu cầu khác.
- Không tự ý xóa file khi chưa được người dùng cho phép.
- Khi nhận nhiệm vụ, ghi vào `memoryshort`; khi hoàn tất, lưu tiến trình ngắn gọn vào `memory` rồi xóa file `memoryshort` của nhiệm vụ đó.
- Với chức năng chưa quen, tìm dự án mã nguồn mở trên GitHub để đối chiếu ý tưởng trước khi viết code từ đầu.
- Khi build app/web, tham khảo cách tổ chức frontend và backend trên GitHub để cấu trúc dễ nhìn, dễ quản lý.
- Người dùng đã yêu cầu dùng skill `codex-dieu-phoi` cho đợt triển khai này: giao code và kiểm thử/review độc lập theo hướng dẫn của skill.

## 8. Phạm vi và cách đọc tài liệu

- Tài liệu này ghi yêu cầu; kết quả triển khai và bằng chứng kiểm tra được lưu trong `memory.md`.
- Những phương án như Vite proxy, tên file cụ thể hoặc thư mục cụ thể là lựa chọn triển khai; không tự coi là nguyên văn yêu cầu của thầy.
- Sửa source local không đồng nghĩa đã cập nhật GitHub hoặc triển khai website. Các việc đó cần được thực hiện theo yêu cầu tương ứng của người dùng.

Cập nhật ngày 01/12/2026 theo nội dung hội thoại và ảnh người dùng cung cấp.
