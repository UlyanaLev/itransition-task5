import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";
import { getUniqIdValue } from "../utils/ids";
import { hashPassword, verifyPassword } from "../utils/password";
import { readToken } from "../utils/tokens";
import { sendVerificationEmail } from "./mailService";

export async function register(name: string, email: string, password: string): Promise<void> {
  const user = await prisma.user.create({
    data: { id: getUniqIdValue(), name, email, passwordHash: await hashPassword(password), status: "unverified" },
    select: { id: true, email: true },
  });
  // nota bene: Delivery failure must not undo an already-created account.
  void sendVerificationEmail(user.id, user.email).catch(() => {
    console.error("Verification email delivery failed");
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
