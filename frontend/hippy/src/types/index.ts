export interface User {
  _id: string;
  fullName?: string;
  fullname?: string;
  email: string;
  profilePic?: string | null;
  profilepic?: string | null;
  createdAt?: string;
}

export interface MessageAttachment {
  url: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text?: string;
  image?: string;
  attachment?: MessageAttachment;
  createdAt: string;
  updatedAt?: string;
}

export interface SignupData {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface UpdateProfileData {
  profilePic: string;
}

export interface AttachmentUploadData {
  data: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface SendMessageData {
  text?: string;
  image?: string | null;
  attachment?: AttachmentUploadData;
}
