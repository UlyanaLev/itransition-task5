import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function port(name: string, value: string): number {
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || !Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`${name} must be a port between 1 and 65535`);
  }
  return parsed;
}

function webOrigin(name: string, value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid HTTP(S) origin`);
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`${name} must be a valid HTTP(S) origin without a path`);
  }
  return url.origin;
}

const databaseUrl = required("DATABASE_URL");
let databaseProtocol: string;
try {
  databaseProtocol = new URL(databaseUrl).protocol;
} catch {
  throw new Error("DATABASE_URL must be a valid PostgreSQL URL");
}
if (!["postgres:", "postgresql:"].includes(databaseProtocol)) {
  throw new Error("DATABASE_URL must be a valid PostgreSQL URL");
}

const authSecret = required("AUTH_SECRET");
if (authSecret.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters");

const nodeEnv = process.env.NODE_ENV || "development";
if (!["development", "test", "production"].includes(nodeEnv)) {
  throw new Error("NODE_ENV must be development, test, or production");
}

const smtpValues = ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM"].map((key) => process.env[key]?.trim());
const smtpConfigured = smtpValues.some(Boolean);
if (smtpConfigured && smtpValues.some((value) => !value)) {
  throw new Error("SMTP_HOST, SMTP_PORT, and SMTP_FROM must be provided together");
}
const smtpUser = process.env.SMTP_USER?.trim();
const smtpPass = process.env.SMTP_PASS;
if (Boolean(smtpUser) !== Boolean(smtpPass) || (!smtpConfigured && (smtpUser || smtpPass))) {
  throw new Error("SMTP_USER and SMTP_PASS require each other and SMTP configuration");
}
const smtpSecure = process.env.SMTP_SECURE || "false";
if (!["true", "false"].includes(smtpSecure)) throw new Error("SMTP_SECURE must be true or false");

const resendApiKey = process.env.RESEND_API_KEY?.trim();
const emailFrom = process.env.EMAIL_FROM?.trim();
if (Boolean(resendApiKey) !== Boolean(emailFrom)) {
  throw new Error("RESEND_API_KEY and EMAIL_FROM must be provided together");
}

export const env = {
  databaseUrl,
  authSecret,
  nodeEnv,
  port: port("PORT", required("PORT")),
  clientUrl: webOrigin("CLIENT_URL", required("CLIENT_URL")),
  serverUrl: webOrigin("SERVER_URL", required("SERVER_URL")),
  resend: resendApiKey && emailFrom ? { apiKey: resendApiKey, from: emailFrom } : null,
  smtp: smtpConfigured ? {
    host: smtpValues[0]!,
    port: port("SMTP_PORT", smtpValues[1]!),
    from: smtpValues[2]!,
    secure: smtpSecure === "true",
    auth: smtpUser && smtpPass ? { user: smtpUser, pass: smtpPass } : undefined,
  } : null,
};
