/* Công dụng file: Cấu hình Vite cho React, Tailwind và build; API gọi trực tiếp backend. */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: "localhost", port: 5173, strictPort: true },
  preview: { host: "localhost", port: 4173 },
  build: { outDir: "dist" },
});
