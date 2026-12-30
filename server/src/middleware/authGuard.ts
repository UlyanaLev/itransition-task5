import { Request, RequestHandler, Response } from "express";
import { env } from "../config/env";
import { prisma } from "../config/db";
import { readToken } from "../utils/tokens";

export const sessionCookie = "session";
export const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax" as const,
  path: "/",
};

export function clearSession(res: Response): void {
  res.clearCookie(sessionCookie, cookieOptions);
}

export async function getSessionUser(req: Request): Promise<{ id: string } | null> {
  const token: unknown = req.cookies?.[sessionCookie];
  const userId = typeof token === "string" ? readToken(token, "session") : null;
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, status: true } });
  return user && user.status !== "blocked" ? { id: user.id } : null;
}

export const authGuard: RequestHandler = async (req, res, next) => {
  // important: Check the database on every protected request, even with a valid cookie.
  const user = await getSessionUser(req);
  if (!user) {
    clearSession(res);
    res.status(401).json({ message: "Authentication required" });
    return;
  }
  next();
};
