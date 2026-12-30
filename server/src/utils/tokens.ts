import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";

type TokenPurpose = "session" | "verification";

export function createToken(userId: string, purpose: TokenPurpose): string {
  return jwt.sign({ purpose }, env.authSecret, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: purpose === "session" ? "7d" : "24h",
  });
}

export function readToken(token: string, purpose: TokenPurpose): string | null {
  try {
    const payload: string | JwtPayload = jwt.verify(token, env.authSecret, { algorithms: ["HS256"] });
    if (typeof payload === "string" || payload.purpose !== purpose || typeof payload.sub !== "string" || !payload.sub) {
      return null;
    }
    return payload.sub;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}
