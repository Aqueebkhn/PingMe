import type { UserDocument } from "../models/user.model.js";

export type AuthenticatedUser = Omit<UserDocument, "password">;

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
