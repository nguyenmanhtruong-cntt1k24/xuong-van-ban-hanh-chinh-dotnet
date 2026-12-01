/* Công dụng file: Các lời gọi API đăng nhập, đăng ký, đăng xuất, đổi mật khẩu và đọc phiên hiện tại. */
/** API tài khoản: đọc phiên, đăng nhập/đăng ký, đổi mật khẩu và đăng xuất. */
import { http } from "./HttpClient";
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
};
