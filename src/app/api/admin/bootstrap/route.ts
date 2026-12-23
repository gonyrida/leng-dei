import { count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { roles, users } from "@/lib/db/schema";
import { auth } from "@/lib/auth/server";

export async function POST() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.email) return Response.json({ error: "Sign in first." }, { status: 401 });
  const bootstrapEmail = process.env.CMS_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  if (!bootstrapEmail || session.user.email.toLowerCase() !== bootstrapEmail) return Response.json({ error: "This account is not eligible for bootstrap." }, { status: 403 });
  const [[adminCount], [role]] = await Promise.all([
    db.select({ value: count() }).from(users).innerJoin(roles, eq(users.roleId, roles.id)).where(eq(roles.name, "super_admin")),
    db.select().from(roles).where(eq(roles.name, "super_admin")).limit(1),
  ]);
  if (adminCount.value > 0) return Response.json({ error: "A super admin already exists." }, { status: 409 });
  const [existing] = await db.select().from(users).where(eq(users.authUserId, session.user.id)).limit(1);
  if (existing) return Response.json({ error: "This user already has a CMS account." }, { status: 409 });
  await db.insert(users).values({ authUserId: session.user.id, email: session.user.email, displayName: session.user.name, roleId: role.id });
  return Response.json({ ok: true }, { status: 201 });
}