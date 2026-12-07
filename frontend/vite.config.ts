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
  const backendOrigin = new URL(target).origin;
  const proxy = {
    // Chỉ proxy endpoint API, không bắt nhầm module /api.config.ts.
    [`^${base}(?:/|\\?|$)`]: {
      target,
      changeOrigin: true,
      cookieDomainRewrite: "",
      configure: (proxy) => {
        proxy.on("proxyReq", (proxyReq, request) => {
          const origin = request.headers.origin;
          if (!origin) return;
          // Chỉ chuyển Origin của chính trang local; không mở proxy cho website khác.
          const scheme = "encrypted" in request.socket && request.socket.encrypted ? "https" : "http";
          const localOrigin = `${scheme}://${request.headers.host}`;
          if (origin !== localOrigin || !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(origin)) {
            proxyReq.destroy(new Error("Nguồn yêu cầu không hợp lệ cho proxy local."));
            return;
          }
          proxyReq.setHeader("Origin", backendOrigin);
        });
        proxy.on("proxyRes", (response, request) => {
          // HTTPS upstream phát cookie Secure; browser dùng HTTP loopback của Vite.
          // Chỉ thay cookie tại dev/preview, không thay bảo mật cookie trên API thật.
          if ("encrypted" in request.socket && request.socket.encrypted) return;
          if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(request.headers.host || "")) return;
          const cookies = response.headers["set-cookie"];
          if (cookies) response.headers["set-cookie"] = cookies.map((cookie) =>
            cookie.replace(/;\s*Secure\b/gi, "").replace(/;\s*SameSite=None\b/gi, "; SameSite=Lax"),
          );
        });
      },
      rewrite: (path: string) => API_BASE_PATH + path.slice(base.length),
    } satisfies import("vite").ProxyOptions,
  };
  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 4173, proxy },
    build: { outDir: "dist" },
  };
});
