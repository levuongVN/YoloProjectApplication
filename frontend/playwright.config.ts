import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5176";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, browserName: "chromium", reducedMotion: "reduce" },
  webServer: [{
    command: "npm run dev -- --port 5176 --strictPort",
    url: baseURL,
    env: { VITE_PREDICTION_MODE: "mock", VITE_MAX_UPLOAD_MB: "5" },
    reuseExistingServer: false,
  }, {
    command: "npm run dev -- --port 5177 --strictPort",
    url: "http://127.0.0.1:5177",
    env: { VITE_PREDICTION_MODE: "api", VITE_API_URL: "http://localhost:5080/api", VITE_MAX_UPLOAD_MB: "5" },
    reuseExistingServer: false,
  }],
});
