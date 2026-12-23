import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, navigationItems } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function PATCH(request: Request, context: RouteContext<"/api/admin/navigation/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { href?: string; label?: string; locale?: "en" | "km" | "fr"; placement?: string; external?: boolean; visible?: boolean; sortOrder?: number } | null;
  if (!body?.href || (!body.href.startsWith("/") && !body.href.startsWith("https://"))) return Response.json({ error: "Use a site path or HTTPS URL." }, { status: 400 });
  await db.update(navigationItems).set({ href: body.href, placement: body.placement === "footer" ? "footer" : "header", external: body.external ?? false, visible: body.visible ?? true, sortOrder: body.sortOrder ?? 0, updatedAt: new Date() }).where(eq(navigationItems.id, id));
  if (body.locale && body.label) await db.insert(contentTranslations).values({ entityType: "navigation", entityId: id, field: "label", locale: body.locale, value: body.label }).onConflictDoUpdate({ target: [contentTranslations.entityType, contentTranslations.entityId, contentTranslations.field, contentTranslations.locale], set: { value: body.label, updatedAt: new Date() } });
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/navigation/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "navigation"), eq(contentTranslations.entityId, id)));
  await db.delete(navigationItems).where(eq(navigationItems.id, id));
  return Response.json({ ok: true });
}