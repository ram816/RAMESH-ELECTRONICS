import { defineConfig, devices } from "@playwright/test";

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const useSystemChrome =
  process.platform === "win32" && !process.env.CI;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://127.0.0.1:3005",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: useSystemChrome
      ? { executablePath: chromePath }
      : undefined,
  },
  projects: [
    {
      name: "desktop-chrome",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm.cmd run start -- -p 3005 -H 127.0.0.1",
    url: "http://127.0.0.1:3005/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      APP_MODE: "sandbox",
      NEXT_PUBLIC_APP_MODE: "sandbox",
      DATA_BACKEND: "sandbox",
      SANDBOX_DATA_DIR: ".sandbox-data/e2e",
      SESSION_SECRET: "e2e-test-session-secret-0123456789abcdef0123456789abcdef",
      OTP_HMAC_SECRET: "e2e-test-otp-secret-0123456789abcdef0123456789abcdef",
      RAZORPAY_WEBHOOK_SECRET: "e2e-razorpay-webhook-secret",
      ADMIN_BOOTSTRAP_TOKEN: "e2e-bootstrap-token-987654",
      E2E_EXPOSE_TEST_OTP: "true",
    },
  },
});
