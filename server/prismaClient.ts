import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prismaClientSingleton?: PrismaClient;
};

export const prisma =
  globalForPrisma.prismaClientSingleton ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaClientSingleton = prisma;
}
