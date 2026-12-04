import { describe, expect, it } from "vitest";
import { historyStatus } from "./historyStatus";

const item = { status: "completed" as const, predictedClass: "early_blight", diseaseName: "Bệnh đốm vòng", isLowConfidence: false };

describe("history status", () => {
  it("uses the persisted confidence flag without asserting the candidate disease", () => {
    const state = historyStatus({ ...item, isLowConfidence: true });
    expect(state.title).toBe("Chưa đủ cơ sở nhận diện");
    expect(state.badge).toBe("Độ tin cậy thấp");
    expect(state.guidance).toContain("chụp lại");
    expect(historyStatus(item).title).toBe("Bệnh đốm vòng");
  });

  it("labels healthy and empty results and gives deleting priority", () => {
    expect(historyStatus({ ...item, predictedClass: "Tomato___Healthy" })).toMatchObject({ tone: "green", title: "Lá khỏe" });
    expect(historyStatus({ ...item, predictedClass: null, diseaseName: null }).title).toBe("Không có kết quả phù hợp");
    expect(historyStatus({ ...item, status: "deleting", isLowConfidence: true }).title).toBe("Đang xử lý xóa");
  });
});
