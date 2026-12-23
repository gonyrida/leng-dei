import "server-only";

import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { roles, users } from "@/lib/db/schema";
import { auth } from "@/lib/auth/server";

export async function getCmsUser() {
  await connection();
  const { data: session } = await auth.getSession();
  if (!session?.user) return null;

  const [user] = await db
    .select({ id: users.id, email: users.email, role: roles.name, active: users.active })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.authUserId, session.user.id))
    .limit(1);

  return user?.active ? { ...user, authUserId: session.user.id } : null;
}

export async function requireCmsUser() {
  const user = await getCmsUser();
  if (!user) throw new Error("FORBIDDEN");
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireCmsUser();
  if (user.role !== "super_admin") throw new Error("FORBIDDEN");
  return user;
}