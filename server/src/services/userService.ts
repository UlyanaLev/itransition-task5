import { prisma } from "../config/db";

export function listUsers() {
  return prisma.user.findMany({
    select: { id: true, name: true, email: true, status: true, lastLoginAt: true, createdAt: true },
    orderBy: [{ lastLoginAt: { sort: "desc", nulls: "last" } }, { id: "asc" }],
  });
}

export function setUserStatus(ids: string[], status: "active" | "blocked") {
  return prisma.user.updateMany({ where: { id: { in: ids } }, data: { status } });
}

export function deleteUsers(ids: string[]) {
  return prisma.user.deleteMany({ where: { id: { in: ids } } });
}

export function deleteUnverifiedUsers() {
  return prisma.user.deleteMany({ where: { status: "unverified" } });
}
