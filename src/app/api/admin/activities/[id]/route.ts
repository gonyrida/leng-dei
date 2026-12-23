import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { activities, activityImages, auditLogs, contentTranslations, mediaAssets } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";
import { activityInputSchema } from "@/lib/validation/content";

export async function GET(_request: Request, context: RouteContext<"/api/admin/activities/[id]">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const [activity] = await db.select().from(activities).where(eq(activities.id, id)).limit(1);
  if (!activity) return Response.json({ error: "Activity not found." }, { status: 404 });
  const [translations, images] = await Promise.all([
    db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "activity"), eq(contentTranslations.entityId, id))),
    db.select({ id: mediaAssets.id, bucketKey: mediaAssets.bucketKey, filename: mediaAssets.filename }).from(activityImages).innerJoin(mediaAssets, eq(activityImages.mediaId, mediaAssets.id)).where(eq(activityImages.activityId, id)).orderBy(activityImages.sortOrder),
  ]);
  const cover = activity.coverMediaId ? await db.select({ bucketKey: mediaAssets.bucketKey }).from(mediaAssets).where(eq(mediaAssets.id, activity.coverMediaId)).limit(1) : [];
  const storage = images.length || cover.length ? getStorageClient() : null;
  const gallery = await Promise.all(images.map(async (image) => ({ ...image, url: storage ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: image.bucketKey }), { expiresIn: 3600 }) : "" })));
  const coverUrl = storage && cover[0] ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: cover[0].bucketKey }), { expiresIn: 3600 }) : "";
  return Response.json({ ...activity, translations, gallery, galleryMediaIds: images.map((image) => image.id), coverUrl });
}

export async function PATCH(request: Request, context: RouteContext<"/api/admin/activities/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const parsed = activityInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const [activity] = await db.update(activities).set({
    slug: input.slug,
    status: input.status,
    categoryId: input.categoryId || null,
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
    location: input.location || null,
    registrationUrl: input.registrationUrl || null,
    registrationInfo: input.registrationInfo || null,
    coverMediaId: input.coverMediaId || null,
    publishedAt: input.status === "published" ? new Date() : null,
    updatedBy: user.id,
    updatedAt: new Date(),
  }).where(eq(activities.id, id)).returning();
  if (!activity) return Response.json({ error: "Activity not found." }, { status: 404 });
  if (input.galleryMediaIds) {
    await db.delete(activityImages).where(eq(activityImages.activityId, id));
    if (input.galleryMediaIds.length) await db.insert(activityImages).values(input.galleryMediaIds.map((mediaId, sortOrder) => ({ activityId: id, mediaId, sortOrder }))).onConflictDoNothing();
  }
  for (const [locale, fields] of Object.entries(input.translations)) {
    for (const [field, value] of Object.entries(fields)) {
      if (!value) continue;
      await db.insert(contentTranslations).values({ entityType: "activity", entityId: id, field, locale: locale as "en" | "km" | "fr", value })
        .onConflictDoUpdate({ target: [contentTranslations.entityType, contentTranslations.entityId, contentTranslations.field, contentTranslations.locale], set: { value, updatedAt: new Date() } });
    }
  }
  await db.insert(auditLogs).values({ userId: user.id, action: input.status === "published" ? "publish" : "update", entityType: "activity", entityId: id, details: { slug: activity.slug } });
  revalidatePath("/activities");
  revalidatePath(`/activities/${activity.slug}`);
  return Response.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/activities/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await db.delete(contentTranslations).where(and(eq(contentTranslations.entityType, "activity"), eq(contentTranslations.entityId, id)));
  const [activity] = await db.delete(activities).where(eq(activities.id, id)).returning({ slug: activities.slug });
  if (!activity) return Response.json({ error: "Activity not found." }, { status: 404 });
  await db.insert(auditLogs).values({ userId: user.id, action: "delete", entityType: "activity", entityId: id, details: { slug: activity.slug } });
  revalidatePath("/activities");
  return Response.json({ ok: true });
}