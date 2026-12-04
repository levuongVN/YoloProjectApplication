import axios from "axios";
import { env } from "../config/env";
import { authClient, authConfigured } from "../features/auth/supabase";

export const apiClient = axios.create({ baseURL: env.apiUrl, timeout: 40_000, allowAbsoluteUrls: false });
if (authConfigured) apiClient.interceptors.request.use(async (request) => {
  const client = await authClient();
  const { data } = await client.auth.getSession();
  if (data.session) request.headers.setAuthorization(`Bearer ${data.session.access_token}`);
  return request;
});

export function apiError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    if (error.response?.status === 403) return "Bạn không có quyền thực hiện thao tác này.";
    if (error.response?.status === 404) return "Dữ liệu này không còn khả dụng.";
    const title = error.response?.data?.title;
    if (typeof title === "string" && error.response!.status < 500) return title;
  }
  return "Chưa thể hoàn tất thao tác. Vui lòng thử lại.";
}
