/* Công dụng file: Cấu hình địa chỉ backend, base path /api và hàm ghép URL; Vite dùng địa chỉ backend để proxy. */
/** Địa chỉ ASP.NET Core mặc định. Chỉ Vite dùng để chuyển tiếp, không gọi khác nguồn từ browser. */
export const DEFAULT_BACKEND_URL = "http://127.0.0.1:5080";
export const API_BASE_PATH = "/api";

/** Chuẩn hóa base path; có thể ghi đè bằng VITE_API_BASE_URL=/gateway/api. */
export function apiBasePath(value?: string): string {
  const base = (value || API_BASE_PATH).trim().replace(/\/+$/, "");
  if (!/^\/(?!\/)[\w/-]+$/.test(base)) {
    throw new Error(
      "VITE_API_BASE_URL phải là đường dẫn cùng nguồn, ví dụ /api. Đặt địa chỉ backend tại API_PROXY_TARGET.",
    );
  }

  return base;
}

/** Ví dụ browser /api/auth → Vite proxy → http://127.0.0.1:5080/api/auth.
 * Backend HTTPS khác cổng: đặt API_PROXY_TARGET=https://localhost:7223 trong .env.local.
 * Không đặt secret trong cấu hình chung hoặc biến VITE_* được bundle vào browser.
 */
export function apiUrl(path: string, basePath?: string): string {
  return (
    apiBasePath(basePath) +
    "/" +
    path.replace(/^\/?api\//, "").replace(/^\/+/, "")
  );
}
