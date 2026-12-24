import { AuthProvider, Role } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  authProvider: AuthProvider;
  isBlocked: boolean;
  phone: string | null;
  address: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
