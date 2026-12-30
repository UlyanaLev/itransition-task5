import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { authGuard } from "./middleware/authGuard";
import { errorHandler } from "./middleware/errorHandler";
import { protectedAuthRoutes, publicAuthRoutes } from "./routes/authRoutes";
import { userRoutes } from "./routes/userRoutes";

export const app = express();

app.use(cors({ origin: env.clientUrl, credentials: true, preflightContinue: true }));
app.use(cookieParser());
app.use("/api/auth", publicAuthRoutes);
app.use(authGuard);
app.options(/.*/, (_req, res) => {
  res.sendStatus(204);
});
app.use(express.json());
app.use("/api/auth", protectedAuthRoutes);
app.use("/api/users", userRoutes);
app.use((_req, res) => {
  res.status(404).json({ message: "Not found" });
});
app.use(errorHandler);
