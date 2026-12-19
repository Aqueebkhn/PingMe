import type { Request, Response } from "express";
import User from "../models/user.model.js";
import Message, { type MessageAttachment } from "../models/message.model.js";
import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

interface AttachmentPayload {
  data?: unknown;
  name?: unknown;
  mimeType?: unknown;
  size?: unknown;
}

interface SendMessageBody {
  text?: string;
  image?: unknown;
  attachment?: AttachmentPayload;
}

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const getUsersForSidebar = async (req: Request, res: Response): Promise<void> => {
  try {
    const loggedInUserId = req.user?._id;
    if (!loggedInUserId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

    res.status(200).json(
      filteredUsers.map((user) => ({
        _id: user._id,
        fullName: user.fullname,
        email: user.email,
        profilePic: user.profilepic || null,
      }))
    );
  } catch (error: unknown) {
    console.error("Error in getUsersForSidebar: ", getErrorMessage(error));
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id: userToChatId } = req.params as { id: string };
    const myId = req.user?._id;
    if (!myId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
  } catch (error: unknown) {
    console.log("Error in getMessages controller: ", getErrorMessage(error));
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, image, attachment } = req.body as SendMessageBody;
    const { id: receiverId } = req.params as { id: string };
    const senderId = req.user?._id;

    if (!senderId) {
      res.status(401).json({ message: "Not authorized" });
      return;
    }

    if (!text?.trim() && !image && !attachment) {
      res.status(400).json({ message: "A message, image, or file is required" });
      return;
    }

    const maxFileSize = 5 * 1024 * 1024;
    if (
      image &&
      (typeof image !== "string" ||
        !image.startsWith("data:image/") ||
        image.length > (maxFileSize * 4) / 3 + 100)
    ) {
      res.status(400).json({ message: "Invalid image attachment (maximum size is 5 MB)" });
      return;
    }

    let imageUrl: string | undefined;
    if (typeof image === "string" && image) {
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    let uploadedAttachment: MessageAttachment | undefined;
    if (attachment) {
      if (
        typeof attachment.data !== "string" ||
        !attachment.data.startsWith("data:") ||
        typeof attachment.name !== "string" ||
        !attachment.name.trim() ||
        typeof attachment.mimeType !== "string" ||
        typeof attachment.size !== "number" ||
        !Number.isFinite(attachment.size) ||
        attachment.size <= 0 ||
        attachment.size > maxFileSize
      ) {
        res.status(400).json({ message: "Invalid file attachment (maximum size is 5 MB)" });
        return;
      }

      const uploadResponse = await cloudinary.uploader.upload(attachment.data, {
        resource_type: "auto",
        folder: "pingme/attachments",
      });
      uploadedAttachment = {
        url: uploadResponse.secure_url,
        name: attachment.name.trim(),
        mimeType: attachment.mimeType,
        size: attachment.size,
      };
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text: text?.trim(),
      image: imageUrl,
      attachment: uploadedAttachment,
    });

    await newMessage.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error: unknown) {
    console.log("Error in sendMessage controller: ", getErrorMessage(error));
    res.status(500).json({ error: "Internal server error" });
  }
};
