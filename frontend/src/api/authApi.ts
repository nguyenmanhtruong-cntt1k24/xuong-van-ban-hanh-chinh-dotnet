/** API tài khoản: đọc phiên, đăng nhập/đăng ký, đổi mật khẩu và đăng xuất. */
import { http, send } from "./HttpClient";
import type { User } from "../types/models";

export type Credentials = { username: string; password: string };
export type Registration = Credentials & { name: string };
type UserResponse = { user: User };
type Success = { ok: boolean };

export const authApi = {
  current(): Promise<UserResponse> {
    return http.get("/api/auth");
  },
  login(credentials: Credentials): Promise<UserResponse> {
    return http.post("/api/auth", { action: "login", ...credentials });
  },
  register(registration: Registration): Promise<{ message: string }> {
    return http.post("/api/auth", { action: "register", ...registration });
  },
  logout(): Promise<Success> {
    return http.post("/api/auth", { action: "logout" });
  },
  changePassword(currentPassword: string, password: string): Promise<Success> {
    return http.post("/api/auth", {
      action: "password",
      currentPassword,
      password,
    });
  },
  // Trang có thể đóng trước khi HTTP hoàn tất: giữ keepalive, bỏ header tài khoản
  // vì App đã dọn tài khoản trong bộ nhớ; cookie vẫn xác định phiên cần kết thúc.
  async logoutOnPageExit(): Promise<void> {
    await send(
      "POST",
      "/api/auth",
      { action: "logout" },
      { keepalive: true, omitAccount: true },
    );
  },
};
