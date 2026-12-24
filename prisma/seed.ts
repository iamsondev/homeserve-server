import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface DemoSeedAccount {
  name: string;
  email: string | undefined;
  password: string | undefined;
  role: Role;
}

const accounts: DemoSeedAccount[] = [
  {
    name: "Demo Customer",
    email: process.env.DEMO_CUSTOMER_EMAIL,
    password: process.env.DEMO_CUSTOMER_PASSWORD,
    role: "CUSTOMER",
  },
  {
    name: "Demo Service Provider",
    email: process.env.DEMO_PROVIDER_EMAIL,
    password: process.env.DEMO_PROVIDER_PASSWORD,
    role: "SERVICE_PROVIDER",
  },
  {
    name: "Demo Admin",
    email: process.env.DEMO_ADMIN_EMAIL,
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: "ADMIN",
  },
];

async function main(): Promise<void> {
  for (const account of accounts) {
    if (!account.email || !account.password) {
      console.warn(`Skipping ${account.role} seed: missing DEMO_* env vars.`);
      continue;
    }

    const email = account.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(account.password, 10);

    // Upsert only the configured demo email; updates role, authProvider,
    // isBlocked, and passwordHash so demo login stays consistent.
    await prisma.user.upsert({
      where: { email },
      update: {
        role: account.role,
        authProvider: "LOCAL",
        isBlocked: false,
        passwordHash,
      },
      create: {
        name: account.name,
        email,
        passwordHash,
        role: account.role,
        authProvider: "LOCAL",
        isBlocked: false,
      },
    });

    console.log(`Seeded demo ${account.role} account.`);
  }
}

main()
  .catch((err) => {
    console.error("Seed failed:", err instanceof Error ? err.message : "Unknown error");
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
