import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { generateToken } from "../lib/utils.js";
import User from "../models/user.model.js";
import cloudinary from "../lib/cloudinary.js";
import type { AuthenticatedUser } from "../types/express.js";

interface PublicUser {
  _id: AuthenticatedUser["_id"];
  fullName: string;
  email: string;
  profilePic: string | null;
  createdAt?: Date;
}

const toPublicUser = (user: AuthenticatedUser): PublicUser => ({
  _id: user._id,
  fullName: user.fullname,
  email: user.email,
  profilePic: user.profilepic || null,
  createdAt: user.createdAt,
});

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const signup = async (req: Request, res: Response): Promise<void> => {
  const { fullName, email, password } = req.body as {
    fullName?: string;
    email?: string;
    password?: string;
  };

  try {
    if (!fullName || !email || !password || password.length < 6) {
      res.status(400).json({ message: "All field required" });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: "Email already exists" });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullname: fullName,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    generateToken(newUser._id, res);

    res.status(201).json(toPublicUser(newUser));
  } catch (error: unknown) {
    console.error("Signup Error:", getErrorMessage(error));
    res.status(500).json({ message: "Server error" });
  }
};

const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  try {
    if (!email || !password) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    generateToken(user._id, res);

    res.status(200).json(toPublicUser(user));
  } catch (error: unknown) {
    console.error("Login Error:", getErrorMessage(error));
    res.status(500).json({ message: "Internal Server Error" });
  }
};

const logout = async (_req: Request, res: Response): Promise<void> => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      secure: process.env.NODE_ENV !== "development",
    });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error: unknown) {
    console.log("Error in logout controller", getErrorMessage(error));
    res.status(500).json({ message: "Internal Server Error" });
  }
};

const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { profilePic } = req.body as { profilePic?: string };
    const userId = req.user?._id;

    if (!userId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    if (!profilePic) {
      res.status(400).json({ message: "Profile picture is required" });
      return;
    }

    const uploadResponse = await cloudinary.uploader.upload(profilePic);
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilepic: uploadResponse.secure_url },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json(toPublicUser(updatedUser));
  } catch (error: unknown) {
    console.error("updatedProfile Error:", getErrorMessage(error), "inavlid data");
    res.status(500).json({ message: "Server error" });
  }
};

const checkAuth = (req: Request, res: Response): void => {
  try {
    if (!req.user) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }
    res.status(200).json(toPublicUser(req.user));
  } catch (error: unknown) {
    console.log("Error in checkAuth controller", getErrorMessage(error));
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export { checkAuth, signup, login, logout, updateProfile };
