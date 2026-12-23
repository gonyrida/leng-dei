import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { albumMedia, contentTranslations, galleryAlbums, mediaAssets } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";

export async function GET(_request: Request, context: RouteContext<"/api/admin/gallery/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const [album] = await db.select().from(galleryAlbums).where(eq(galleryAlbums.id, id)).limit(1);
  if (!album) return Response.json({ error: "Album not found." }, { status: 404 });
  const [translations, images] = await Promise.all([
    db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "gallery_album"), eq(contentTranslations.entityId, id))),
    db.select({ id: mediaAssets.id, bucketKey: mediaAssets.bucketKey, filename: mediaAssets.filename, contentType: mediaAssets.contentType }).from(albumMedia).innerJoin(mediaAssets, eq(albumMedia.mediaId, mediaAssets.id)).where(eq(albumMedia.albumId, id)).orderBy(albumMedia.sortOrder),
  ]);
  const storage = images.length ? getStorageClient() : null;
  const media = await Promise.all(images.map(async (image) => ({
    ...image,
    url: storage ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: image.bucketKey }), { expiresIn: 3600 }) : "",
  })));
  return Response.json({ ...album, translations, images: media });
}

export async function PATCH(request: Request, context: RouteContext<"/api/admin/gallery/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { slug?: string; title?: string; description?: string; locale?: "en" | "km" | "fr"; active?: boolean; sortOrder?: number } | null;
  if (!body?.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug)) return Response.json({ error: "A valid album slug is required." }, { status: 400 });
  await db.update(galleryAlbums).set({ slug: body.slug, active: body.active ?? true, sortOrder: body.sortOrder ?? 0, updatedAt: new Date() }).where(eq(galleryAlbums.id, id));
  if (body.locale && body.title) for (const [field, value] of Object.entries({ title: body.title, description: body.description })) {
    if (value) await db.insert(contentTranslations).values({ entityType: "gallery_album", entityId: id, field, locale: body.locale, value }).onConflictDoUpdate({ target: [contentTranslations.entityType, contentTranslations.entityId, contentTranslations.field, contentTranslations.locale], set: { value, updatedAt: new Date() } });
  }
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/gallery/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "gallery_album"), eq(contentTranslations.entityId, id)));
  await db.delete(albumMedia).where(eq(albumMedia.albumId, id));
  await db.delete(galleryAlbums).where(eq(galleryAlbums.id, id));
  return Response.json({ ok: true });
}