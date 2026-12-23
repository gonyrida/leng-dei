import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { contentTranslations, galleryAlbums } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(galleryAlbums).orderBy(asc(galleryAlbums.sortOrder));
  const translations = await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "gallery_album"));
  return Response.json(rows.map((row) => ({ ...row, translations: translations.filter((item) => item.entityId === row.id) })));
}

export async function POST(request: Request) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { slug?: string; title?: string; description?: string; locale?: "en" | "km" | "fr"; sortOrder?: number } | null;
  if (!body?.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug) || !body.title || !body.locale) return Response.json({ error: "Album slug, title, and language are required." }, { status: 400 });
  const [album] = await db.insert(galleryAlbums).values({ slug: body.slug, sortOrder: body.sortOrder ?? 0 }).returning();
  await db.insert(contentTranslations).values({ entityType: "gallery_album", entityId: album.id, field: "title", locale: body.locale, value: body.title });
  if (body.description) await db.insert(contentTranslations).values({ entityType: "gallery_album", entityId: album.id, field: "description", locale: body.locale, value: body.description });
  return Response.json({ id: album.id }, { status: 201 });
}