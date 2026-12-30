import { RequestHandler } from "express";
import * as userService from "../services/userService";
import { objectBody, userIds } from "../utils/validation";

export const list: RequestHandler = async (_req, res) => {
  res.json({ users: await userService.listUsers() });
};

export const block: RequestHandler = async (req, res) => {
  const result = await userService.setUserStatus(userIds(objectBody(req.body).ids), "blocked");
  res.json({ count: result.count });
};

export const unblock: RequestHandler = async (req, res) => {
  const result = await userService.setUserStatus(userIds(objectBody(req.body).ids), "active");
  res.json({ count: result.count });
};

export const remove: RequestHandler = async (req, res) => {
  const result = await userService.deleteUsers(userIds(objectBody(req.body).ids));
  res.json({ count: result.count });
};

export const removeUnverified: RequestHandler = async (_req, res) => {
  const result = await userService.deleteUnverifiedUsers();
  res.json({ count: result.count });
};
