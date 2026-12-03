// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LocalImage } from "./LocalImage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("allocates a URL for each image and releases it on replacement and unmount", () => {
  const createObjectURL = vi.fn().mockReturnValueOnce("blob:preview").mockReturnValueOnce("blob:result");
  const revokeObjectURL = vi.fn();
  class TestUrl extends URL {
    static createObjectURL = createObjectURL;
    static revokeObjectURL = revokeObjectURL;
  }
  vi.stubGlobal("URL", TestUrl);
  const first = new File(["first"], "first.png", { type: "image/png" });
  const second = new File(["second"], "second.png", { type: "image/png" });

  const { rerender, unmount } = render(<LocalImage file={first} alt="Preview" />);
  expect(screen.getByRole("img", { name: "Preview" })).toHaveAttribute("src", "blob:preview");
  rerender(<LocalImage file={second} alt="Result" />);
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  expect(screen.getByRole("img", { name: "Result" })).toHaveAttribute("src", "blob:result");
  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:result");
  expect(revokeObjectURL).toHaveBeenCalledTimes(2);
});
