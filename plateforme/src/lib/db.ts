import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '@/generated/prisma/client'

export function creerClient(url: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) })
}

const globale = globalThis as unknown as { prisma?: PrismaClient }
export const prisma: PrismaClient = globale.prisma ?? creerClient(process.env.DATABASE_URL ?? 'file:./prisma/dev.db')
if (process.env.NODE_ENV !== 'production') globale.prisma = prisma
