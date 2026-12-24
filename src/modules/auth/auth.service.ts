import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { signAccessToken } from "../../utils/jwt";
import {
  DemoLoginInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
} from "./auth.validation";

const googleClient = new OAuth2Client();

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  authProvider: true,
  isBlocked: true,
  phone: true,
  address: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const registerUser = async (input: RegisterInput) => {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  let user;
  try {
    user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: "CUSTOMER",
        authProvider: "LOCAL",
        phone: input.phone,
        address: input.address,
      },
      select: safeUserSelect,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new AppError("An account with this email already exists", 409);
    }
    throw err;
  }

  const token = signAccessToken({ sub: user.id, role: user.role });
  return { user, token };
};

const DEMO_CREDENTIALS: Record<
  DemoLoginInput["role"],
  { email?: string; password?: string }
> = {
  CUSTOMER: {
    email: env.DEMO_CUSTOMER_EMAIL,
    password: env.DEMO_CUSTOMER_PASSWORD,
  },
  SERVICE_PROVIDER: {
    email: env.DEMO_PROVIDER_EMAIL,
    password: env.DEMO_PROVIDER_PASSWORD,
  },
  ADMIN: {
    email: env.DEMO_ADMIN_EMAIL,
    password: env.DEMO_ADMIN_PASSWORD,
  },
};

export const loginWithDemoRole = async (role: DemoLoginInput["role"]) => {
  const creds = DEMO_CREDENTIALS[role];
  if (!creds.email || !creds.password) {
    throw new AppError(
      `Demo account for ${role} is not configured on the server`,
      503
    );
  }

  const { user, token } = await loginUser({
    email: creds.email.trim().toLowerCase(),
    password: creds.password,
  });

  if (user.role !== role) {
    throw new AppError("Configured demo account role mismatch", 403);
  }

  return { user, token };
};

export const loginUser = async (input: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...safeUserSelect,
      passwordHash: true,
    },
  });

  if (!user || !user.passwordHash) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.isBlocked) {
    throw new AppError("Your account has been blocked. Please contact support.", 403);
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const { passwordHash: _removed, ...safeUser } = user;
  const token = signAccessToken({ sub: safeUser.id, role: safeUser.role });
  return { user: safeUser, token };
};

export const loginWithDemoRole = async (
  role: "CUSTOMER" | "SERVICE_PROVIDER" | "ADMIN"
) => {
  const credsMap: Record<
    "CUSTOMER" | "SERVICE_PROVIDER" | "ADMIN",
    { email?: string; password?: string }
  > = {
    CUSTOMER: {
      email: process.env.DEMO_CUSTOMER_EMAIL,
      password: process.env.DEMO_CUSTOMER_PASSWORD,
    },
    SERVICE_PROVIDER: {
      email: process.env.DEMO_PROVIDER_EMAIL,
      password: process.env.DEMO_PROVIDER_PASSWORD,
    },
    ADMIN: {
      email: process.env.DEMO_ADMIN_EMAIL,
      password: process.env.DEMO_ADMIN_PASSWORD,
    },
  };

  const creds = credsMap[role];
  if (!creds.email || !creds.password) {
    throw new AppError("Demo account for this role is not configured", 503);
  }

  return loginUser({ email: creds.email, password: creds.password });
};

export const loginWithGoogle = async (input: GoogleLoginInput) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError("Google login is not configured on the server", 503);
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: input.idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError("Invalid or expired Google token", 401);
  }

  if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
    throw new AppError("Google account email is not verified", 401);
  }

  const email = payload.email.toLowerCase();
  const googleId = payload.sub;

  let user = await prisma.user.findUnique({
    where: { googleId },
    select: safeUserSelect,
  });

  if (!user) {
    const existingByEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true, authProvider: true, googleId: true },
    });

    if (existingByEmail) {
      if (existingByEmail.authProvider === "GOOGLE" && existingByEmail.googleId !== googleId) {
        throw new AppError(
          "This email is already associated with a different Google account.",
          409
        );
      }
      throw new AppError(
        "An account with this email already exists. Please sign in with email and password.",
        409
      );
    }

    user = await prisma.user.create({
      data: {
        name: payload.name?.trim() || email.split("@")[0],
        email,
        role: "CUSTOMER",
        authProvider: "GOOGLE",
        googleId,
      },
      select: safeUserSelect,
    });
  }

  if (user.isBlocked) {
    throw new AppError("Your account has been blocked. Please contact support.", 403);
  }

  const token = signAccessToken({ sub: user.id, role: user.role });
  return { user, token };
};

const DEMO_CREDENTIALS: Record<
  DemoLoginInput["role"],
  { email?: string; password?: string }
> = {
  CUSTOMER: {
    email: env.DEMO_CUSTOMER_EMAIL,
    password: env.DEMO_CUSTOMER_PASSWORD,
  },
  SERVICE_PROVIDER: {
    email: env.DEMO_PROVIDER_EMAIL,
    password: env.DEMO_PROVIDER_PASSWORD,
  },
  ADMIN: {
    email: env.DEMO_ADMIN_EMAIL,
    password: env.DEMO_ADMIN_PASSWORD,
  },
};

export const loginWithDemoRole = async (role: DemoLoginInput["role"]) => {
  const creds = DEMO_CREDENTIALS[role];
  if (!creds.email || !creds.password) {
    throw new AppError(
      `Demo account for ${role} is not configured on the server`,
      503
    );
  }

  const { user, token } = await loginUser({
    email: creds.email.trim().toLowerCase(),
    password: creds.password,
  });

  if (user.role !== role) {
    throw new AppError("Configured demo account role mismatch", 403);
  }

  return { user, token };
};
