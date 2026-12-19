import mongoose, { type Document, type Model, type Types } from "mongoose";

export interface MessageAttachment {
  url: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface IMessage {
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  text?: string;
  image?: string;
  attachment?: MessageAttachment;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface MessageDocument extends IMessage, Document {
  _id: Types.ObjectId;
}

const messageSchema = new mongoose.Schema<MessageDocument>(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
    },
    image: {
      type: String,
    },
    attachment: {
      url: {
        type: String,
      },
      name: {
        type: String,
      },
      mimeType: {
        type: String,
      },
      size: {
        type: Number,
      },
    },
  },
  { timestamps: true }
);

const Message: Model<MessageDocument> = mongoose.model<MessageDocument>("Message", messageSchema);

export default Message;
