import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";
dotenv.config();

export default defineConfig({
  tsconfig: "./tsconfig.json",
  testDir: "./tests",

  testMatch: "**/*.spec.ts",

  fullyParallel: false,
  workers: 1,

  retries: process.env.CI ? 2 : 0,

  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:8080",

    viewport: null,
    actionTimeout: 10_000,
    navigationTimeout: 30_000,

    screenshot: "on",

    video: "on",

    trace: "retain-on-failure",
  },

  reporter: [
    ["allure-playwright"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["list"],
  ],
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",

        launchOptions: {
          args: ["--start-maximized", "--disable-infobars"],
        },
      },
    },
    // {
    //   name: "firefox",
    //   use: {
    //     browserName: "firefox",

    //     launchOptions: {
    //       args: ["--start-maximized", "--disable-infobars"],
    //     },
    //   },
    // },
  ],
});
