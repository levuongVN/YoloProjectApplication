import axios from "axios";
import { env } from "../config/env";
import { predictionResponse } from "../types/prediction";
import { apiClient, apiProblemCode } from "./apiClient";
import { mockPredict, type MockScenario } from "./mockPredictionService";

export async function predict(file: File, scenario: MockScenario, signal: AbortSignal, intent?: string) {
  if (env.mode === "mock") return predictionResponse.parse(await mockPredict(scenario, signal));

  const form = new FormData();
  form.append("image", file);
  form.append("saveResult", "false");
  if (intent) form.append("intent", intent);
  try {
    const response = await apiClient.post<unknown>("/predictions", form, { signal });
    const result = predictionResponse.safeParse(response.data);
    if (!result.success) throw new Error("Dịch vụ trả về kết quả không hợp lệ. Vui lòng thử lại.");
    return result.data;
  } catch (error) {
    if (!axios.isAxiosError(error) || axios.isCancel(error)) throw error;
    if (["ECONNABORTED", "ETIMEDOUT"].includes(error.code ?? "") || error.response?.status === 504) {
      throw new Error("Quá thời gian xử lý ảnh. Vui lòng thử lại.");
    }
    const reason = apiProblemCode(error);
    if (reason === "model_busy") throw new Error("Model đang xử lý ảnh khác. Hãy thử lại.");
    if (reason === "model_inference_failed") throw new Error("Model tạm thời không xử lý được ảnh.");
    if (reason === "model_missing") throw new Error("Máy chủ chưa có tệp model YOLO26-M ONNX.");
    if (reason === "model_checksum_invalid") throw new Error("Tệp model YOLO26-M không vượt qua bước kiểm tra toàn vẹn.");
    if (reason?.startsWith("model_")) throw new Error("Model nhận diện chưa sẵn sàng.");
    if (error.response?.status === 413) throw new Error("Ảnh vượt quá giới hạn của máy chủ.");
    if (error.response?.status === 400) {
      const body = error.response.data as { errors?: { image?: unknown } } | undefined;
      const imageError = body?.errors?.image;
      if (Array.isArray(imageError) && typeof imageError[0] === "string") throw new Error(imageError[0]);
      throw new Error("Máy chủ không đọc được ảnh đã chọn.");
    }
    if (error.response?.status === 429) throw new Error("Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.");
    throw new Error("Không thể kết nối dịch vụ nhận diện. Vui lòng thử lại.");
  }
}
