/* Công dụng file: Lớp gửi HTTP dùng chung: cookie, tài khoản, timeout và xử lý lỗi phiên. */
/** Gửi HTTP cùng nguồn: cookie, tài khoản, timeout và lỗi phiên; không chứa nghiệp vụ. */
import { apiUrl } from "../../api.config";

/** Module nghiệp vụ chọn rõ GET/POST/PUT/DELETE; transport chỉ xử lý giao thức. */
export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
export type RequestOptions = {
  signal?: AbortSignal;
  keepalive?: boolean;
  omitAccount?: boolean;
};
let account: number | undefined;
let accountEpoch = 0;

export function setAccount(id?: number): void {
  accountEpoch++;
  account = id;
}

export async function send(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<Response> {
  const requestAccount = account;
  const requestEpoch = accountEpoch;
  const response = await fetch(
    apiUrl(path, import.meta.env.VITE_API_BASE_URL),
    {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal ?? AbortSignal.timeout(90000),
      ...(options.keepalive ? { keepalive: true } : {}),
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(!options.omitAccount && requestAccount
          ? { "X-Account-ID": String(requestAccount) }
          : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
  );
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    if (
      !options.omitAccount &&
      requestAccount && requestAccount === account && requestEpoch === accountEpoch &&
      response.status === 401
    ) {
      window.dispatchEvent(new Event("session-expired"));
    }
    throw Error(data.error || `Yêu cầu thất bại (${response.status}).`);
  }
  return response;
}

async function json<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await send(method, path, body);
  return response.status === 204 ? (undefined as T) : response.json();
}

export const http = {
  get: <T>(path: string): Promise<T> => json("GET", path),
  post: <T>(path: string, body: unknown): Promise<T> =>
    json("POST", path, body),
  put: <T>(path: string, body: unknown): Promise<T> => json("PUT", path, body),
  delete: <T>(path: string, body: unknown): Promise<T> =>
    json("DELETE", path, body),
};
