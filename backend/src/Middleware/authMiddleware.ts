
import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import User from "../models/User.js";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        authVersion: number;
      };
    }
  }
}

interface AuthTokenPayload extends JwtPayload {
  sub: string;
  authVersion: number;
}

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      res.status(401).json({
        message: "Authentication required"
      });
      return;
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      res.status(401).json({
        message: "Authentication required"
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
      console.error("JWT_SECRET is missing or too short");
      res.status(500).json({
        message: "Authentication service is not configured"
      });
      return;
    }

    let decoded: string | JwtPayload;

    try {
      decoded = jwt.verify(token, secret, {
        issuer: "afterUniversity",
        algorithms: ["HS256"]
      });
    } catch {
      res.status(401).json({
        message: "Invalid or expired token"
      });
      return;
    }

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !Number.isInteger(decoded.authVersion) ||
      (decoded.authVersion as number) < 0
    ) {
      res.status(401).json({
        message: "Invalid token"
      });
      return;
    }

    const payload = decoded as AuthTokenPayload;

    const user = await User.findById(payload.sub)
      .select("_id authVersion")
      .lean();

    if (!user || user.authVersion !== payload.authVersion) {
      res.status(401).json({
        message: "Session expired. Please log in again."
      });
      return;
    }

    req.auth = {
      userId: String(user._id),
      authVersion: user.authVersion
    };

    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    res.status(500).json({
      message: "Authentication failed"
    });
  }
};
