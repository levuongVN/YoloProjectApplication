import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { filterCatalog } from "../disease-library/catalog";
import { mockCatalog } from "../disease-library/mockCatalog";
import { formatResearchPercent, isOfficialModel, modelClasses, officialModel, researchSplits, scopeGroups, testMetrics } from "./officialModel";

const readRepositoryFile = (path: string) => readFileSync(resolve(process.cwd(), "..", path), "utf8");

describe("official model metadata", () => {
  it("matches the backend's ordered mapping, identity and thresholds", () => {
    const source = readRepositoryFile("backend/TomatoCare.Api/Services/Onnx/Yolo26Model.cs");
    const expected = [...source.matchAll(/^\s+new\("([^"]+)", "([^"]+)", "([^"]+)", "([^"]+)"\),$/gm)]
      .map(([, exportName, key, label, category], id) => ({ exportName, key, label, category, id }));
    expect(modelClasses).toHaveLength(9);
    expect(modelClasses).toEqual(expected);
    expect(scopeGroups.map((group) => group.classes.length)).toEqual([6, 2, 1]);
    expect(modelClasses.map((entry) => entry.key)).not.toContain("bacterial_spot");
    expect(source).toContain(`new("${officialModel.name}", "${officialModel.version}", "${officialModel.taskType}")`);
    expect(source).toContain(officialModel.sha256);
    expect(source).toContain(`Side = ${officialModel.inputSide}`);
    expect(source).toContain(`Confidence = ${officialModel.confidence.toFixed(2)}f`);
    expect(source).toContain(`NmsIou = ${officialModel.nmsIou.toFixed(2)}f`);
  });

  it("uses the documented counts and exact Test metrics", () => {
    const card = readRepositoryFile("docs/MODEL_CARD.md");
    expect(researchSplits.map((split) => split.count)).toEqual([3431, 404, 404]);
    expect(card).toContain("3.431 ảnh train, 404 ảnh validation, 404 ảnh test");
    for (const { name, value } of testMetrics) expect(card).toContain(`| ${name} | ${formatResearchPercent(value)} |`);
  });

  it("limits versioned report copy to matching real results", () => {
    expect(isOfficialModel({ mode: "model", model: officialModel })).toBe(true);
    expect(isOfficialModel({ mode: "mock", model: officialModel })).toBe(false);
    expect(isOfficialModel({ mode: "model", model: { ...officialModel, version: "previous" } })).toBe(false);
    expect(isOfficialModel({ mode: "model", model: { ...officialModel, taskType: "classification" } })).toBe(false);
  });

  it("intersects published rows with AI scope, query and category", () => {
    expect(filterCatalog(mockCatalog, "", "Vi khuẩn", "ho-tro")).toEqual([]);
    expect(filterCatalog(mockCatalog, "dom vi khuan", "Vi khuẩn", "tra-cuu").map((item) => item.className)).toEqual(["bacterial_spot"]);
    expect(filterCatalog(mockCatalog, "dom vong", "Nấm", "ho-tro").map((item) => item.className)).toEqual(["early_blight"]);
    expect(filterCatalog([{ ...mockCatalog[0], modelSupported: undefined }], "", "Tất cả", "tra-cuu")).toEqual([]);
  });
});
