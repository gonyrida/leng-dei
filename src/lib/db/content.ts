import "server-only";

import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { and, asc, eq, inArray, lte, or } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  activities,
  activityCategories,
  activityImages,
  albumMedia,
  galleryAlbums,
  mediaAssets,
  contentTranslations,
  impactStatistics,
  navigationItems,
  pageSections,
  pages,
  programs,
  teamMembers,
} from "@/lib/db/schema";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";

export type Locale = "en" | "km" | "fr";
export type Translations = Record<string, Partial<Record<Locale, string>>>;

function valueFor(rows: typeof contentTranslations.$inferSelect[], field: string, locale: Locale) {
  const fieldRows = rows.filter((row) => row.field === field);
  return fieldRows.find((row) => row.locale === locale)?.value
    ?? fieldRows.find((row) => row.locale === "en")?.value
    ?? "";
}

export async function getPublishedPage(slug: string, locale: Locale = "en") {
  const [page] = await db.select().from(pages).where(and(eq(pages.slug, slug), eq(pages.status, "published"))).limit(1);
  if (!page) return null;

  const sections = await db.select().from(pageSections)
    .where(and(eq(pageSections.pageId, page.id), eq(pageSections.enabled, true)))
    .orderBy(asc(pageSections.sortOrder));
  const ids = sections.map((section) => section.id);
  const translations = ids.length
    ? await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "section"), inArray(contentTranslations.entityId, ids)))
    : [];

  return {
    page,
    sections: sections.map((section) => {
      const rows = translations.filter((translation) => translation.entityId === section.id);
      return {
        ...section,
        content: Object.fromEntries([...new Set(rows.map((row) => row.field))].map((field) => [field, valueFor(rows, field, locale)])),
        missingTranslation: locale !== "en" && !rows.some((row) => row.locale === locale),
      };
    }),
  };
}

export async function getPublishedPrograms(locale: Locale = "en") {
  const rows = await db.select().from(programs).where(eq(programs.status, "published")).orderBy(asc(programs.sortOrder));
  const ids = rows.map((program) => program.id);
  const translations = ids.length
    ? await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "program"), inArray(contentTranslations.entityId, ids)))
    : [];

  return rows.map((program) => {
    const values = translations.filter((translation) => translation.entityId === program.id);
    return { ...program, title: valueFor(values, "title", locale), summary: valueFor(values, "summary", locale), description: valueFor(values, "description", locale) };
  });
}

export async function getPublishedActivities(locale: Locale = "en") {
  const rows = await db.select({
    id: activities.id,
    slug: activities.slug,
    startsAt: activities.startsAt,
    endsAt: activities.endsAt,
    location: activities.location,
    coverMediaId: activities.coverMediaId,
    categoryId: activities.categoryId,
    categorySlug: activityCategories.slug,
  }).from(activities)
    .leftJoin(activityCategories, eq(activities.categoryId, activityCategories.id))
    .where(and(
      or(eq(activities.status, "published"), and(eq(activities.status, "draft"), lte(activities.scheduledAt, new Date()))),
    )).orderBy(asc(activities.startsAt));
  const ids = rows.map((activity) => activity.id);
  const translations = ids.length
    ? await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "activity"), inArray(contentTranslations.entityId, ids)))
    : [];
  return rows.map((activity) => {
    const values = translations.filter((translation) => translation.entityId === activity.id);
    return { ...activity, title: valueFor(values, "title", locale), summary: valueFor(values, "summary", locale), description: valueFor(values, "description", locale) };
  });
}

export async function getActivityBySlug(slug: string, locale: Locale = "en") {
  const [activity] = await db.select().from(activities)
    .where(and(eq(activities.slug, slug), or(
      eq(activities.status, "published"),
      and(eq(activities.status, "draft"), lte(activities.scheduledAt, new Date())),
    ))).limit(1);
  if (!activity) return null;
  const [category] = activity.categoryId
    ? await db.select().from(activityCategories).where(eq(activityCategories.id, activity.categoryId)).limit(1)
    : [];
  const rows = await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "activity"), eq(contentTranslations.entityId, activity.id)));
  const [images, cover] = await Promise.all([
    db.select({ id: mediaAssets.id, bucketKey: mediaAssets.bucketKey, filename: mediaAssets.filename }).from(activityImages).innerJoin(mediaAssets, eq(activityImages.mediaId, mediaAssets.id)).where(eq(activityImages.activityId, activity.id)).orderBy(asc(activityImages.sortOrder)),
    activity.coverMediaId ? db.select({ bucketKey: mediaAssets.bucketKey }).from(mediaAssets).where(eq(mediaAssets.id, activity.coverMediaId)).limit(1) : [],
  ]);
  const storage = images.length || cover.length ? getStorageClient() : null;
  const gallery = await Promise.all(images.map(async (image) => ({
    ...image,
    url: storage ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: image.bucketKey }), { expiresIn: 3600 }) : "",
  })));
  const coverUrl = storage && cover[0]
    ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: cover[0].bucketKey }), { expiresIn: 3600 })
    : "";
  return {
    ...activity,
    category: category?.slug ?? "",
    title: valueFor(rows, "title", locale),
    summary: valueFor(rows, "summary", locale),
    description: valueFor(rows, "description", locale),
    coverUrl,
    gallery,
  };
}

export async function getPublicNavigation(locale: Locale = "en") {
  const items = await db.select().from(navigationItems)
    .where(and(eq(navigationItems.visible, true), eq(navigationItems.placement, "header")))
    .orderBy(asc(navigationItems.sortOrder));
  const ids = items.map((item) => item.id);
  const translations = ids.length
    ? await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "navigation"), inArray(contentTranslations.entityId, ids)))
    : [];
  return items.map((item) => ({
    ...item,
    label: valueFor(translations.filter((translation) => translation.entityId === item.id), "label", locale),
  }));
}

export async function getActiveImpactStatistics(locale: Locale = "en") {
  const rows = await db.select().from(impactStatistics).where(eq(impactStatistics.active, true)).orderBy(asc(impactStatistics.sortOrder));
  const ids = rows.map((row) => row.id);
  const translations = ids.length
    ? await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "impact_statistic"), inArray(contentTranslations.entityId, ids)))
    : [];
  return rows.map((row) => ({ ...row, label: valueFor(translations.filter((translation) => translation.entityId === row.id), "label", locale) }));
}

export async function getPublishedTeam(locale: Locale = "en") {
  const rows = await db.select().from(teamMembers).where(eq(teamMembers.active, true)).orderBy(asc(teamMembers.sortOrder));
  const ids = rows.map((member) => member.id);
  const translations = ids.length
    ? await db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "team_member"), inArray(contentTranslations.entityId, ids)))
    : [];
  const mediaIds = rows.map((member) => member.imageMediaId).filter((id): id is string => Boolean(id));
  const assets = mediaIds.length ? await db.select().from(mediaAssets).where(inArray(mediaAssets.id, mediaIds)) : [];
  const storage = assets.length ? getStorageClient() : null;
  return Promise.all(rows.map(async (member) => {
    const values = translations.filter((translation) => translation.entityId === member.id);
    const asset = assets.find((item) => item.id === member.imageMediaId);
    return {
      id: member.id,
      name: valueFor(values, "name", locale),
      position: valueFor(values, "position", locale),
      description: valueFor(values, "description", locale),
      imageUrl: asset && storage ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: asset.bucketKey }), { expiresIn: 3600 }) : "",
    };
  }));
}

export async function getPublishedGallery(locale: Locale = "en") {
  const albums = await db.select().from(galleryAlbums).where(eq(galleryAlbums.active, true)).orderBy(asc(galleryAlbums.sortOrder));
  const albumIds = albums.map((album) => album.id);
  if (!albumIds.length) return [];
  const [translations, images] = await Promise.all([
    db.select().from(contentTranslations).where(and(eq(contentTranslations.entityType, "gallery_album"), inArray(contentTranslations.entityId, albumIds))),
    db.select({ albumId: albumMedia.albumId, id: mediaAssets.id, bucketKey: mediaAssets.bucketKey, filename: mediaAssets.filename }).from(albumMedia).innerJoin(mediaAssets, eq(albumMedia.mediaId, mediaAssets.id)).where(inArray(albumMedia.albumId, albumIds)).orderBy(asc(albumMedia.sortOrder)),
  ]);
  const storage = images.length ? getStorageClient() : null;
  const signedImages = await Promise.all(images.map(async (image) => ({
    ...image,
    url: storage ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: image.bucketKey }), { expiresIn: 3600 }) : "",
  })));
  return albums.map((album) => {
    const values = translations.filter((translation) => translation.entityId === album.id);
    return {
      ...album,
      title: valueFor(values, "title", locale),
      description: valueFor(values, "description", locale),
      images: signedImages.filter((image) => image.albumId === album.id),
    };
  });
}