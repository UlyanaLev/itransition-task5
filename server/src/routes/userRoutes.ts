import { Router } from "express";
import * as userController from "../controllers/userController";

export const userRoutes = Router();
userRoutes.get("/", userController.list);
userRoutes.post("/block", userController.block);
userRoutes.post("/unblock", userController.unblock);
userRoutes.delete("/unverified", userController.removeUnverified);
userRoutes.delete("/", userController.remove);
