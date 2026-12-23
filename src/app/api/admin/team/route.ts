import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, teamMembers } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder));
  const translations = await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "team_member"));
  return Response.json(rows.map((row) => ({ ...row, translations: translations.filter((item) => item.entityId === row.id) })));
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { locale?: "en" | "km" | "fr"; name?: string; position?: string; description?: string; imageMediaId?: string | null; active?: boolean; sortOrder?: number } | null;
  if (!body?.name?.trim() || !body.locale || !["en", "km", "fr"].includes(body.locale)) return Response.json({ error: "A name and language are required." }, { status: 400 });
  const [member] = await db.insert(teamMembers).values({ active: body.active ?? true, sortOrder: body.sortOrder ?? 0, imageMediaId: body.imageMediaId || null }).returning();
  for (const [field, value] of Object.entries({ name: body.name, position: body.position, description: body.description })) if (value) await db.insert(contentTranslations).values({ entityType: "team_member", entityId: member.id, field, locale: body.locale, value });
  return Response.json({ id: member.id }, { status: 201 });
}