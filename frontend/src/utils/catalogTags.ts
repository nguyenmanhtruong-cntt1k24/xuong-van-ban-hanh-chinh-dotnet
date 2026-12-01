/* Công dụng file: Hàm xử lý danh sách thẻ của mẫu để hiển thị và lọc danh mục. */
import type { Template } from "../types/models";

/** Tách nhãn nhóm để mỗi loại văn bản có một bộ lọc độc lập. */
export function splitTags(label: string): string[] {
  return label.split(",").map(value => value.trim()).filter(Boolean)
    .map(value => value.charAt(0).toLocaleUpperCase("vi") + value.slice(1));
}

export function templateTags(template: Template): string[] {
  // Thẻ do dữ liệu mẫu quyết định; không suy đoán hay bỏ thẻ theo tiêu đề.
  // Mảng rỗng có nghĩa mẫu chưa được gắn thẻ; chỉ dùng cat cho dữ liệu cũ thiếu tags.
  return [...new Set((template.tags ?? splitTags(template.cat)).map(tag => tag.trim()).filter(Boolean))];
}
