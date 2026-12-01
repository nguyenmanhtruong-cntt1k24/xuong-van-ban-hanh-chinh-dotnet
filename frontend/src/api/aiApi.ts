/* Công dụng file: Gửi yêu cầu soạn hoặc rà soát nội dung tới API AI của backend. */
/** POST yêu cầu soạn/rà soát tới backend; nhận nội dung văn bản từ nhà cung cấp AI. */
import { http } from "./HttpClient";

export type AIConnection = { provider: string; model: string; key: string };
export type AIMode = "generate" | "review";
export type AIRequest = AIConnection & { mode: AIMode; prompt: string };

export const aiApi = {
  complete(input: AIRequest): Promise<{ text: string }> {
    return http.post("/api/ai", input);
  },
};
