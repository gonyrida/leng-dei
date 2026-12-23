import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { websiteSettings } from "@/lib/db/schema";
import { requireSuperAdmin } from "@/lib/auth/authorization";

export async function GET() {
  if (!await requireSuperAdmin().catch(() => null)) return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json(await db.select().from(websiteSettings).orderBy(asc(websiteSettings.key)));
}

export async function PUT(request: Request) {
  const user = await requireSuperAdmin().catch(() => null);
  if (!user) return Response.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null) as { settings?: { key: string; value: unknown }[] } | null;
  if (!Array.isArray(body?.settings) || body.settings.length > 50 || body.settings.some((setting) => !/^[a-z0-9_.-]{2,120}$/.test(setting.key))) return Response.json({ error: "Invalid settings payload." }, { status: 400 });
  for (const setting of body.settings) await db.insert(websiteSettings).values({ key: setting.key, value: setting.value }).onConflictDoUpdate({ target: websiteSettings.key, set: { value: setting.value, updatedAt: new Date() } });
  return Response.json({ ok: true, updatedBy: user.email });
}