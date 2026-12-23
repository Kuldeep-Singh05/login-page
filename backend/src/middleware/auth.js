import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { sendError } from "../utils/userHelpers.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return sendError(res, 401, "Please sign in again.");
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);

    if (!user) {
      return sendError(res, 401, "Account not found. Please login again.");
    }

    req.user = user;
    return next();
  } catch {
    return sendError(res, 401, "Session expired. Please sign in again.");
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return sendError(res, 403, "Admin access is required.");
  }

  return next();
}
