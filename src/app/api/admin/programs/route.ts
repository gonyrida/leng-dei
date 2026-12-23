import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, programs } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(programs).orderBy(asc(programs.sortOrder));
  const translations = await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "program"));
  return Response.json(rows.map((row) => ({ ...row, translations: translations.filter((item) => item.entityId === row.id) })));
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { slug?: string; status?: string; sortOrder?: number; coverMediaId?: string | null; locale?: string; title?: string; summary?: string; description?: string } | null;
  if (!body?.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug) || !["en", "km", "fr"].includes(body.locale ?? "")) return Response.json({ error: "A valid slug and language are required." }, { status: 400 });
  const [program] = await db.insert(programs).values({ slug: body.slug, status: body.status === "draft" ? "draft" : "published", sortOrder: body.sortOrder ?? 0, coverMediaId: body.coverMediaId || null, createdBy: user.id, updatedBy: user.id }).returning();
  for (const [field, value] of Object.entries({ title: body.title, summary: body.summary, description: body.description })) {
    if (value) await db.insert(contentTranslations).values({ entityType: "program", entityId: program.id, field, locale: body.locale as "en" | "km" | "fr", value });
  }
  return Response.json({ id: program.id }, { status: 201 });
}