/* Công dụng file: Địa chỉ backend và hàm tạo URL gọi API trực tiếp. */
export const DEFAULT_BACKEND_URL = "https://localhost:7225";
export const API_BASE_PATH = "/api";

/** Dev gọi trực tiếp BE; build cùng BE có thể đặt VITE_API_BASE_URL=/api. */
export function apiBasePath(value?: string): string {
  const base = (value?.trim() || DEFAULT_BACKEND_URL + API_BASE_PATH).replace(/\/+$/, "");
  if (!/^\/(?!\/)[\w/-]+$/.test(base)) {
    const url = new URL(base);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error("VITE_API_BASE_URL phải là URL HTTP(S) của API hoặc đường dẫn /api.");
    }
  }
  return base;
}

export function apiUrl(path: string, basePath?: string): string {
  return apiBasePath(basePath) + "/" + path.replace(/^\/?api\//, "").replace(/^\/+/, "");
}
