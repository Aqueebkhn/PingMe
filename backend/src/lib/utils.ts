import type { Response } from "express";
import jwt from "jsonwebtoken";
import type { Types } from "mongoose";

const generateToken = (userId: Types.ObjectId | string, res: Response): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not defined");
  }

  const token = jwt.sign({ id: userId.toString() }, secret, {
    expiresIn: "30d",
  });

  res.cookie("token", token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    secure: process.env.NODE_ENV !== "development",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  return token;
};

export { generateToken };
