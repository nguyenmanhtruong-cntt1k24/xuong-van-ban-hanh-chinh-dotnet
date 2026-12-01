/* Công dụng file: Gọi API tải dữ liệu làm việc và lưu trạng thái/bản nháp theo tài khoản. */
/** GET dữ liệu làm việc; PUT lưu một khóa bản nháp/thiết lập/hồ sơ. */
import { http } from "./HttpClient";
import type { Snapshot } from "../types/models";

export const workspaceApi = {
  snapshot(): Promise<Snapshot> {
    return http.get("/api/data");
  },
  saveState(key: string, value: unknown): Promise<{ saved: boolean }> {
    return http.put("/api/data", { key, value });
  },
};
