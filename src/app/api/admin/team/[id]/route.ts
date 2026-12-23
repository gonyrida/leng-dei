import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, teamMembers } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/team/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { locale?: "en" | "km" | "fr"; name?: string; position?: string; description?: string; imageMediaId?: string | null; active?: boolean; sortOrder?: number } | null;
  await db.update(teamMembers).set({ active: body?.active ?? true, sortOrder: body?.sortOrder ?? 0, imageMediaId: body?.imageMediaId || null, updatedAt: new Date() }).where(eq(teamMembers.id, id));
  if (body?.locale) for (const [field, value] of Object.entries({ name: body.name, position: body.position, description: body.description })) if (value) await db.insert(contentTranslations).values({ entityType: "team_member", entityId: id, field, locale: body.locale, value }).onConflictDoUpdate({ target: [contentTranslations.entityType, contentTranslations.entityId, contentTranslations.field, contentTranslations.locale], set: { value, updatedAt: new Date() } });
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/team/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "team_member"), eq(contentTranslations.entityId, id)));
  await db.delete(teamMembers).where(eq(teamMembers.id, id));
  return Response.json({ ok: true });
}