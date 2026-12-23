import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, impactStatistics } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(impactStatistics).orderBy(asc(impactStatistics.sortOrder));
  const translations = await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "impact_statistic"));
  return Response.json(rows.map((row) => ({ ...row, translations: translations.filter((item) => item.entityId === row.id) })));
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { key?: string; value?: string; label?: string; locale?: "en" | "km" | "fr"; sortOrder?: number } | null;
  if (!body?.key || !body.value || !body.label || !body.locale) return Response.json({ error: "Key, value, label, and language are required." }, { status: 400 });
  const [stat] = await db.insert(impactStatistics).values({ key: body.key, value: body.value, sortOrder: body.sortOrder ?? 0 }).returning();
  await db.insert(contentTranslations).values({ entityType: "impact_statistic", entityId: stat.id, field: "label", locale: body.locale, value: body.label });
  return Response.json({ id: stat.id }, { status: 201 });
}