import { RequestHandler } from "express";
import { clearSession, cookieOptions, getSessionUser, sessionCookie } from "../middleware/authGuard";
import * as authService from "../services/authService";
import { createToken } from "../utils/tokens";
import { emailAddress, nonEmptyString, objectBody } from "../utils/validation";

export const session: RequestHandler = async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) clearSession(res);
  res.json({ authenticated: Boolean(user) });
};

export const register: RequestHandler = async (req, res) => {
  const body = objectBody(req.body);
  await authService.register(
    nonEmptyString(body.name, "name"),
    emailAddress(body.email),
    nonEmptyString(body.password, "password", false),
  );
  res.status(201).json({ message: "Registration successful. Please check your email for verification." });
};

export const login: RequestHandler = async (req, res) => {
  const body = objectBody(req.body);
  const userId = await authService.login(
    emailAddress(body.email),
    nonEmptyString(body.password, "password", false),
  );
  res.cookie(sessionCookie, createToken(userId, "session"), { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ message: "Login successful" });
};

export const verifyEmail: RequestHandler = async (req, res) => {
  const token = nonEmptyString(req.query.token, "token");
  await authService.verifyEmail(token);
  res.json({ message: "Verification processed" });
};

export const logout: RequestHandler = (_req, res) => {
  clearSession(res);
  res.json({ message: "Logged out" });
};
