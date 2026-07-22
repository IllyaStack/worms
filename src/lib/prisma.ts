import "dotenv/config";
import { PrismaClient } from "@/generated/prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL || "";
const match = connectionString.match(/:\/\/([^:]+):([^@]+)@/);
const user = match ? decodeURIComponent(match[1]) : undefined;
const password = match ? decodeURIComponent(match[2]) : undefined;

const pool = new Pool({
  connectionString,
  user,
  password
});

const adapter = new PrismaPg(pool);

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  process.env.NODE_ENV === "production"
    ? (globalForPrisma.prisma ||= new PrismaClient({ adapter }))
    : new PrismaClient({ adapter, log: ["query"] });
