import { json, Router } from "express";
import * as authController from "../controllers/authController";

export const publicAuthRoutes = Router();
publicAuthRoutes.get("/session", authController.session);
publicAuthRoutes.options(["/register", "/login", "/verify-email"], (_req, res) => {
  res.sendStatus(204);
});
publicAuthRoutes.post("/register", json(), authController.register);
publicAuthRoutes.post("/login", json(), authController.login);
publicAuthRoutes.get("/verify-email", authController.verifyEmail);

export const protectedAuthRoutes = Router();
protectedAuthRoutes.post("/logout", authController.logout);
