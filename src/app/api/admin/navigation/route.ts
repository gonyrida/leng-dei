import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, navigationItems } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(navigationItems).orderBy(asc(navigationItems.placement), asc(navigationItems.sortOrder));
  const translations = await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "navigation"));
  return Response.json(rows.map((row) => ({ ...row, translations: translations.filter((item) => item.entityId === row.id) })));
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { href?: string; label?: string; locale?: "en" | "km" | "fr"; placement?: string; external?: boolean; visible?: boolean; sortOrder?: number } | null;
  if (!body?.href?.startsWith("/") && !body?.href?.startsWith("https://")) return Response.json({ error: "Use a site path or HTTPS URL." }, { status: 400 });
  if (!body.label || !body.locale) return Response.json({ error: "A label and language are required." }, { status: 400 });
  const [item] = await db.insert(navigationItems).values({ href: body.href, placement: body.placement === "footer" ? "footer" : "header", external: body.external ?? false, visible: body.visible ?? true, sortOrder: body.sortOrder ?? 0 }).returning();
  await db.insert(contentTranslations).values({ entityType: "navigation", entityId: item.id, field: "label", locale: body.locale, value: body.label });
  return Response.json({ id: item.id }, { status: 201 });
}