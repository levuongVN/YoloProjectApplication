const defaults = { apiUrl: "http://localhost:5080/api", maxUploadMb: 5, predictionMode: "mock" } as const;

export function parseEnvironment(values: Record<string, unknown>) {
  const mode = values.VITE_PREDICTION_MODE ?? defaults.predictionMode;
  if (mode !== "mock" && mode !== "api") {
    throw new Error("VITE_PREDICTION_MODE phải là mock hoặc api.");
  }

  const maxUploadMb = Number(values.VITE_MAX_UPLOAD_MB ?? defaults.maxUploadMb);
  if (!Number.isFinite(maxUploadMb) || maxUploadMb <= 0 || maxUploadMb > 5) {
    throw new Error("VITE_MAX_UPLOAD_MB phải lớn hơn 0 và tối đa 5.");
  }

  const apiUrl = new URL(String(values.VITE_API_URL ?? defaults.apiUrl));
  if (!["http:", "https:"].includes(apiUrl.protocol) || apiUrl.username || apiUrl.password || apiUrl.search || apiUrl.hash) {
    throw new Error("VITE_API_URL phải là URL HTTP(S) hợp lệ, không kèm thông tin đăng nhập, query hoặc fragment.");
  }
  return { mode, maxUploadMb, apiUrl: apiUrl.href.replace(/\/+$/, "") };
}

export const env = parseEnvironment(import.meta.env);
