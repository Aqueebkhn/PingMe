import mongoose, { type Document, type Model, type Types } from "mongoose";

export interface IUser {
  email: string;
  fullname: string;
  password: string;
  profilepic?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserDocument extends IUser, Document {
  _id: Types.ObjectId;
}

const userSchema = new mongoose.Schema<UserDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    fullname: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    profilepic: {
      type: String,
    },
  },
  { timestamps: true }
);

const User: Model<UserDocument> = mongoose.model<UserDocument>("User", userSchema);

export default User;
