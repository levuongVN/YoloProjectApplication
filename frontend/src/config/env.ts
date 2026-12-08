const defaults = { apiUrl: "http://localhost:5080/api", maxUploadMb: 5, predictionMode: "api" } as const;

export function parseEnvironment(values: Record<string, unknown>) {
  const mode = values.VITE_PREDICTION_MODE ?? defaults.predictionMode;
  if (mode !== "mock" && mode !== "api") {
    throw new Error("VITE_PREDICTION_MODE phải là mock hoặc api.");
  }
  if (mode === "mock" && values.PROD === true && values.MODE !== "test") {
    throw new Error("Chế độ mô phỏng chỉ dùng trong development hoặc kiểm thử.");
  }

  const maxUploadMb = Number(values.VITE_MAX_UPLOAD_MB ?? defaults.maxUploadMb);
  if (!Number.isFinite(maxUploadMb) || maxUploadMb <= 0 || maxUploadMb > 5) {
    throw new Error("VITE_MAX_UPLOAD_MB phải lớn hơn 0 và tối đa 5.");
  }

  const configuredApiUrl = String(values.VITE_API_URL ?? defaults.apiUrl);
  let apiUrl = "/api";
  if (configuredApiUrl !== "/api") {
    const url = new URL(configuredApiUrl);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error("VITE_API_URL phải là /api hoặc URL HTTP(S) hợp lệ, không kèm thông tin đăng nhập, query hoặc fragment.");
    }
    apiUrl = url.href.replace(/\/+$/, "");
  }
  const supabaseUrl = String(values.VITE_SUPABASE_URL ?? "").trim();
  const publishableKey = String(values.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim();
  if (Boolean(supabaseUrl) !== Boolean(publishableKey)) {
    throw new Error("Cần cấu hình đồng thời URL Supabase và publishable key.");
  }
  if (supabaseUrl) {
    const url = new URL(supabaseUrl);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
      url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
      !publishableKey.startsWith("sb_publishable_")) {
      throw new Error("Supabase yêu cầu URL dự án và publishable key công khai hợp lệ.");
    }
  }
  return { mode, maxUploadMb, apiUrl,
    supabase: supabaseUrl && mode === "api" ? { url: supabaseUrl, publishableKey } : null };
}

export const env = parseEnvironment(import.meta.env);
