import { ErrorRequestHandler } from "express";
import { isUniqueViolation } from "../utils/dbErrors";
import { HttpError } from "../utils/httpError";

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (isUniqueViolation(error)) {
    res.status(409).json({ message: "A record with this value already exists" });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    res.status(400).json({ message: "Invalid JSON" });
    return;
  }
  console.error("Request failed", error);
  res.status(500).json({ message: "Internal server error" });
};
