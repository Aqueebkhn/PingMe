import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import User from "../models/user.model.js";
import type { AuthenticatedUser } from "../types/express.js";

interface TokenPayload extends JwtPayload {
  id: string;
}

const protectRoutes = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.token as string | undefined;
    if (!token) {
      res.status(401).json({ message: "Not authorized, no token" });
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({ message: "Server configuration error" });
      return;
    }

    const decoded = jwt.verify(token, secret) as TokenPayload;
    if (!decoded || !decoded.id) {
      res.status(401).json({ message: "Not authorized, token failed" });
      return;
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      res.status(401).json({ message: "Not authorized, user not found" });
      return;
    }

    req.user = user as AuthenticatedUser;
    next();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Auth Middleware Error:", message);
    res.status(401).json({ message: "Not authorized, invalid token" });
  }
};

export default protectRoutes;
