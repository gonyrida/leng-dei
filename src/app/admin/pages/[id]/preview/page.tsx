import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, pageSections, pages } from "@/lib/db/schema";
import { requireCmsUser } from "@/lib/auth/authorization";
import { PageSections } from "@/components/public/page-sections";

export default async function PagePreview(props: PageProps<"/admin/pages/[id]/preview">) {
  await requireCmsUser();
  const { id } = await props.params;
  const [page] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!page) notFound();
  const sections = await db.select().from(pageSections).where(eq(pageSections.pageId, id)).orderBy(asc(pageSections.sortOrder));
  const translations = await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "section"));
  const content = sections.filter((section) => section.enabled).map((section) => ({ ...section, content: Object.fromEntries(translations.filter((row) => row.entityId === section.id && row.locale === "en").map((row) => [row.field, row.value])), missingTranslation: false }));
  return <><div className="preview-banner"><strong>Preview · {page.status}</strong><a href={`/admin/pages/${page.id}`}>Return to editor</a></div><PageSections sections={content} locale="en" /></>;
}