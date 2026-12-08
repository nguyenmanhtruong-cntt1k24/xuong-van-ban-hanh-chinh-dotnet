/* Công dụng file: Axios dùng chung: cookie, tài khoản, timeout và xử lý lỗi phiên. */
import axios, { type AxiosResponse } from "axios";
import { apiUrl } from "../../api.config";

export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
export type RequestOptions = {
  signal?: AbortSignal;
  keepalive?: boolean;
  omitAccount?: boolean;
  responseType?: "json" | "blob";
};
const client = axios.create({
  withCredentials: true,
  timeout: 90000,
  adapter: "fetch",
  validateStatus: () => true,
});
let account: number | undefined;
let accountEpoch = 0;

export function setAccount(id?: number): void {
  accountEpoch++;
  account = id;
}

export async function send<T = unknown>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<AxiosResponse<T>> {
  const requestAccount = account;
  const requestEpoch = accountEpoch;
  const response = await client.request<T>({
    url: apiUrl(path, import.meta.env.VITE_API_BASE_URL),
    method,
    data: body,
    signal: options.signal,
    responseType: options.responseType ?? "json",
    fetchOptions: { cache: "no-store", keepalive: options.keepalive ?? false },
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(!options.omitAccount && requestAccount
        ? { "X-Account-ID": String(requestAccount) }
        : {}),
    },
  });
  if (response.status < 200 || response.status >= 300) {
    let data: { error?: string } = {};
    if (response.data instanceof Blob) {
      try { data = JSON.parse(await response.data.text()); } catch { /* Lỗi không phải JSON. */ }
    } else if (response.data && typeof response.data === "object") {
      data = response.data;
    }
    if (
      !options.omitAccount && requestAccount && requestAccount === account &&
      requestEpoch === accountEpoch && response.status === 401
    ) {
      window.dispatchEvent(new Event("session-expired"));
    }
    throw Error(data.error || `Yêu cầu thất bại (${response.status}).`);
  }
  return response;
}

async function json<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
  const response = await send<T>(method, path, body);
  return response.status === 204 ? (undefined as T) : response.data;
}

export const http = {
  get: <T>(path: string): Promise<T> => json("GET", path),
  post: <T>(path: string, body: unknown): Promise<T> => json("POST", path, body),
  put: <T>(path: string, body: unknown): Promise<T> => json("PUT", path, body),
  delete: <T>(path: string, body: unknown): Promise<T> => json("DELETE", path, body),
};
