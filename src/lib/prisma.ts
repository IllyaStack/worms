import { PrismaClient } from "@/generated/prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Перезапуск PrismaClient для оновлення схеми в розробці
export const prisma =
  process.env.NODE_ENV === "production"
    ? (globalForPrisma.prisma ||= new PrismaClient({ adapter }))
    : new PrismaClient({ adapter, log: ["query"] });
