import { and, asc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { auditLogs, contentTranslations, pageSections, pages } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { pageInputSchema } from "@/lib/validation/content";

export async function GET(_request: Request, context: RouteContext<"/api/admin/pages/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const [page] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!page) return Response.json({ error: "Page not found." }, { status: 404 });
  const sections = await db.select().from(pageSections).where(eq(pageSections.pageId, id)).orderBy(asc(pageSections.sortOrder));
  const sectionIds = sections.map((section) => section.id);
  const translations = sectionIds.length ? await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "section")) : [];
  return Response.json({ ...page, sections: sections.map((section) => ({ ...section, translations: translations.filter((translation) => translation.entityId === section.id) })) });
}

export async function PATCH(request: Request, context: RouteContext<"/api/admin/pages/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const parsed = pageInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const [page] = await db.update(pages).set({ slug: input.slug, status: input.status, seoTitle: input.seoTitle || null, seoDescription: input.seoDescription || null, publishedAt: input.status === "published" ? new Date() : null, updatedBy: user.id, updatedAt: new Date() }).where(eq(pages.id, id)).returning();
  if (!page) return Response.json({ error: "Page not found." }, { status: 404 });
  const currentSections = await db.select({ id: pageSections.id }).from(pageSections).where(eq(pageSections.pageId, id));
  const currentIds = currentSections.map((section) => section.id);
  if (currentIds.length) await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "section"), inArray(contentTranslations.entityId, currentIds)));
  await db.delete(pageSections).where(eq(pageSections.pageId, id));
  for (const [index, section] of input.sections.entries()) {
    const [row] = await db.insert(pageSections).values({ pageId: id, type: section.type, data: section.data, sortOrder: index, enabled: section.enabled }).returning();
    for (const [locale, fields] of Object.entries(section.translations ?? {})) {
      for (const [field, value] of Object.entries(fields)) {
        if (value) await db.insert(contentTranslations).values({ entityType: "section", entityId: row.id, field, locale: locale as "en" | "km" | "fr", value });
      }
    }
  }
  await db.insert(auditLogs).values({ userId: user.id, action: input.status === "published" ? "publish" : "update", entityType: "page", entityId: id, details: { slug: page.slug } });
  revalidatePath(`/${page.slug === "home" ? "" : page.slug}`);
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/pages/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const currentSections = await db.select({ id: pageSections.id }).from(pageSections).where(eq(pageSections.pageId, id));
  const currentIds = currentSections.map((section) => section.id);
  if (currentIds.length) await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "section"), inArray(contentTranslations.entityId, currentIds)));
  const [page] = await db.delete(pages).where(eq(pages.id, id)).returning({ slug: pages.slug });
  if (!page) return Response.json({ error: "Page not found." }, { status: 404 });
  await db.insert(auditLogs).values({ userId: user.id, action: "delete", entityType: "page", entityId: id, details: { slug: page.slug } });
  revalidatePath(`/${page.slug}`);
  return Response.json({ ok: true });
}