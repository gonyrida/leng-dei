import { asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { auditLogs, contentTranslations, pageSections, pages } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { pageInputSchema } from "@/lib/validation/content";

export async function GET() {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(pages).orderBy(asc(pages.sortOrder));
  return Response.json(rows);
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = pageInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const [page] = await db.insert(pages).values({ slug: input.slug, status: input.status, seoTitle: input.seoTitle || null, seoDescription: input.seoDescription || null, publishedAt: input.status === "published" ? new Date() : null, createdBy: user.id, updatedBy: user.id }).returning();
  for (const [index, section] of input.sections.entries()) {
    const [row] = await db.insert(pageSections).values({ pageId: page.id, type: section.type, data: section.data, sortOrder: index, enabled: section.enabled }).returning();
    for (const [locale, fields] of Object.entries(section.translations ?? {})) {
      for (const [field, value] of Object.entries(fields)) {
        if (value) await db.insert(contentTranslations).values({ entityType: "section", entityId: row.id, field, locale: locale as "en" | "km" | "fr", value });
      }
    }
  }
  await db.insert(auditLogs).values({ userId: user.id, action: input.status === "published" ? "publish" : "create", entityType: "page", entityId: page.id, details: { slug: page.slug } });
  revalidatePath(`/${page.slug === "home" ? "" : page.slug}`);
  return Response.json({ id: page.id }, { status: 201 });
}