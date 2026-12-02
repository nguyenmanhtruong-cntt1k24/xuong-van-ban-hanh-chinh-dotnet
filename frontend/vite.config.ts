/* Công dụng file: Cấu hình Vite: React, Tailwind, cổng dev/preview, proxy API và thư mục build dist. */
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { DEFAULT_BACKEND_URL, API_BASE_PATH, apiBasePath } from "./api.config";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Chỉ đọc ở máy chủ Vite; không truyền biến môi trường riêng tư sang browser.
  const target =
    process.env.API_PROXY_TARGET || env.API_PROXY_TARGET || DEFAULT_BACKEND_URL;
  const base = apiBasePath(env.VITE_API_BASE_URL);
  const proxy = {
    // Chỉ proxy endpoint API, không bắt nhầm module /api.config.ts.
    [`^${base}(?:/|\\?|$)`]: {
      target,
      changeOrigin: false,
      rewrite: (path: string) => API_BASE_PATH + path.slice(base.length),
    },
  };
  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 4173, proxy },
    build: { outDir: "dist" },
  };
});
