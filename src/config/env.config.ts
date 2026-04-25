import dotenv from "dotenv";
dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Thiếu biến môi trường bắt buộc: ${name}. ` +
        `Thiết lập biến môi trường trong file .env`,
    );
  }
  return value;
}

export const ENV = {
  BASE_URL: process.env.BASE_URL ?? "http://localhost:8080",
  ADMIN_USER: requireEnv("ADMIN_USER"),
  ADMIN_PASSWORD: requireEnv("ADMIN_PASSWORD"),
  TEST_USER: requireEnv("TEST_USER"),
  TEST_PASSWORD: requireEnv("TEST_PASSWORD"),

  UPLOAD_DIR: "test-data/upload-files",
} as const;
