import fs from "fs";
import path from "path";

function loadEnvFile(file: string) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(path.resolve(process.cwd(), ".env"));
loadEnvFile(path.resolve(process.cwd(), "../../.env"));

export const config = {
  mysql: {
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD ?? "ampns",
    database: process.env.MYSQL_DATABASE || "ampns",
  },
  jwtSecret: process.env.JWT_SECRET || "ampns-fyp-change-me-in-production",
  port: Number(process.env.API_PORT || 4000),
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:3000",
  seedOnBoot: process.env.SEED_ON_BOOT !== "false",
  googleSheetId: process.env.GOOGLE_SHEET_ID || "1tFIe8NCm7osu-5IAsP5rerHNe-Ms3y9eFb87_WT9wcc",
  resendApiKey: process.env.RESEND_API_KEY || "",
  resendFrom: process.env.RESEND_FROM || "AMS <onboarding@resend.dev>",
};

export type Role = "admin" | "alumni" | "student" | "viewer";

export type AuthUser = {
  userId: number;
  email: string;
  role: Role;
  fullName: string;
  isVerified: boolean;
  department: string | null;
};
