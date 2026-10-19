import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthUser, Role, config } from "../config";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser) {
  return jwt.sign(user, config.jwtSecret, { expiresIn: "7d", algorithm: "HS256" });
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function requireAuth(roles?: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const token =
      (req.cookies?.token as string | undefined) ||
      (header?.startsWith("Bearer ") ? header.slice(7) : undefined);
    if (!token) {
      return res.status(401).json({ error: "Authentication required" });
    }
    try {
      const payload = jwt.verify(token, config.jwtSecret) as AuthUser;
      req.user = payload;
      if (payload.role !== "admin" && !payload.isVerified) {
        return res.status(403).json({ error: "Account pending verification" });
      }
      if (!["admin", "alumni", "student", "viewer"].includes(payload.role)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      // Admin inherits every role at the API layer (RBAC superuser).
      if (roles && payload.role !== "admin" && !roles.includes(payload.role)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      next();
    } catch {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
  };
}
