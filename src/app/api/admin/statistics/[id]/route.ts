import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, impactStatistics } from "@/lib/db/schema";
import { getCmsUser, requireSuperAdmin } from "@/lib/auth/authorization";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/statistics/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { key?: string; value?: string; label?: string; locale?: "en" | "km" | "fr"; active?: boolean; sortOrder?: number } | null;
  if (!body?.key || !body.value) return Response.json({ error: "Key and value are required." }, { status: 400 });
  await db.update(impactStatistics).set({ key: body.key, value: body.value, active: body.active ?? true, sortOrder: body.sortOrder ?? 0, updatedAt: new Date() }).where(eq(impactStatistics.id, id));
  if (body.locale && body.label) await db.insert(contentTranslations).values({ entityType: "impact_statistic", entityId: id, field: "label", locale: body.locale, value: body.label }).onConflictDoUpdate({ target: [contentTranslations.entityType, contentTranslations.entityId, contentTranslations.field, contentTranslations.locale], set: { value: body.label, updatedAt: new Date() } });
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/statistics/[id]">) {
  if (!await requireSuperAdmin().catch(() => null)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "impact_statistic"), eq(contentTranslations.entityId, id)));
  await db.delete(impactStatistics).where(eq(impactStatistics.id, id));
  return Response.json({ ok: true });
}