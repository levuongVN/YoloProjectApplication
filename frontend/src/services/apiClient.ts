import axios from "axios";
import { env } from "../config/env";
import { authClient, authConfigured } from "../features/auth/supabase";

declare module "axios" {
  interface AxiosRequestConfig {
    expectedAccount?: string;
  }
}

export const apiClient = axios.create({ baseURL: env.apiUrl, timeout: 40_000, allowAbsoluteUrls: false });
if (authConfigured) apiClient.interceptors.request.use(async (request) => {
  const client = await authClient();
  const { data } = await client.auth.getSession();
  if (request.expectedAccount && data.session?.user.id !== request.expectedAccount) throw new AccountChangedError();
  if (data.session) request.headers.setAuthorization(`Bearer ${data.session.access_token}`);
  return request;
});

class AccountChangedError extends Error {}

export function apiProblemCode(error: unknown) {
  if (!axios.isAxiosError(error)) return undefined;
  const code = error.response?.data?.code;
  return typeof code === "string" ? code : undefined;
}

export function needsSignIn(error: unknown) {
  return error instanceof AccountChangedError || axios.isAxiosError(error) && error.response?.status === 401;
}

export function apiError(error: unknown) {
  if (needsSignIn(error)) return "Phiên đăng nhập đã thay đổi hoặc hết hạn. Vui lòng đăng nhập lại.";
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return "Bạn không có quyền thực hiện thao tác này.";
    if (error.response?.status === 404) return "Dữ liệu này không còn khả dụng.";
    const title = error.response?.data?.title;
    const code = apiProblemCode(error);
    if (typeof title === "string" && (error.response!.status < 500 || code === "save_unavailable" || code?.startsWith("model_"))) return title;
  }
  return "Chưa thể hoàn tất thao tác. Vui lòng thử lại.";
}
