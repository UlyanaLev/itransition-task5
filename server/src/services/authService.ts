import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { getUniqIdValue } from "../utils/ids";
import { hashPassword, verifyPassword } from "../utils/password";
import { readToken } from "../utils/tokens";
import { sendVerificationEmail } from "./mailService";

const smtpErrorCodes = new Set([
  "EAUTH", "ECONNECTION", "EDNS", "EENVELOPE", "EMESSAGE", "EPROTOCOL", "ESTREAM",
  "ETIMEDOUT", "ETLS", "EREQUIRETLS", "ECONNREFUSED", "ECONNRESET", "ENOTFOUND",
  "EAI_AGAIN", "EHOSTUNREACH", "ENETUNREACH", "ERESEND",
]);
const smtpCommands = new Set([
  "API", "CONN", "EHLO", "HELO", "STARTTLS", "AUTH", "AUTH PLAIN", "AUTH LOGIN",
  "AUTH CRAM-MD5", "AUTH XOAUTH2", "MAIL FROM", "RCPT TO", "DATA", "RSET",
]);
const smtpMessages = [
  "Invalid login", "Connection timeout", "Greeting never received", "Server closed the connection",
  "Connection closed unexpectedly", "No recipients defined", "Data command failed", "Message failed",
  "Resend API request failed",
  "Can't send mail - all recipients were rejected",
];

function safeMailError(error: unknown): Record<string, string | number> {
  if (typeof error !== "object" || error === null) return {};
  const details: Record<string, string | number> = {};
  if ("code" in error && typeof error.code === "string" && smtpErrorCodes.has(error.code)) {
    details.code = error.code;
  }
  if ("command" in error && typeof error.command === "string" && smtpCommands.has(error.command)) {
    details.command = error.command;
  }
  if ("responseCode" in error && typeof error.responseCode === "number" &&
      Number.isInteger(error.responseCode) && error.responseCode >= 400 && error.responseCode <= 599) {
    details.responseCode = error.responseCode;
  }
  if ("code" in error && error.code === "ERESEND" && "status" in error &&
      typeof error.status === "number" && Number.isInteger(error.status) && error.status >= 300 && error.status <= 599) {
    details.status = error.status;
  }
  if ("message" in error && typeof error.message === "string") {
    const text = error.message;
    details.message = smtpMessages.find((message) =>
      text === message || text.startsWith(`${message}:`)) ?? "[redacted]";
  }
  return details;
}

export async function register(name: string, email: string, password: string): Promise<void> {
  const user = await prisma.user.create({
    data: { id: getUniqIdValue(), name, email, passwordHash: await hashPassword(password), status: "unverified" },
    select: { id: true, email: true },
  });
  // nota bene: Delivery failure must not undo an already-created account.
  void sendVerificationEmail(user.id, user.email).catch((error: unknown) => {
    console.error("Verification email delivery failed", safeMailError(error));
  });
}

export async function login(email: string, password: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.status === "blocked" || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid credentials or account blocked");
  }
  const result = await prisma.user.updateMany({
    where: { id: user.id, status: { not: "blocked" } },
    data: { lastLoginAt: new Date() },
  });
  if (result.count !== 1) throw new HttpError(401, "Invalid credentials or account blocked");
  return user.id;
}

export async function verifyEmail(token: string): Promise<void> {
  const userId = readToken(token, "verification");
  if (!userId) throw new HttpError(400, "Invalid or expired verification link");
  // important: The conditional update cannot reactivate a blocked account.
  await prisma.user.updateMany({ where: { id: userId, status: "unverified" }, data: { status: "active" } });
}
