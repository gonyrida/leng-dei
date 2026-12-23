import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, programs } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/programs/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { slug?: string; status?: "draft" | "published" | "archived"; sortOrder?: number; coverMediaId?: string | null; locale?: "en" | "km" | "fr"; title?: string; summary?: string; description?: string } | null;
  if (!body?.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug)) return Response.json({ error: "A valid slug is required." }, { status: 400 });
  await db.update(programs).set({ slug: body.slug, status: body.status ?? "published", sortOrder: body.sortOrder ?? 0, coverMediaId: body.coverMediaId || null, updatedBy: user.id, updatedAt: new Date() }).where(eq(programs.id, id));
  if (body.locale) for (const [field, value] of Object.entries({ title: body.title, summary: body.summary, description: body.description })) {
    if (!value) continue;
    await db.insert(contentTranslations).values({ entityType: "program", entityId: id, field, locale: body.locale, value }).onConflictDoUpdate({ target: [contentTranslations.entityType, contentTranslations.entityId, contentTranslations.field, contentTranslations.locale], set: { value, updatedAt: new Date() } });
  }
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/programs/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "program"), eq(contentTranslations.entityId, id)));
  await db.delete(programs).where(eq(programs.id, id));
  return Response.json({ ok: true });
}