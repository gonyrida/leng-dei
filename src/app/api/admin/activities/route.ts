import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { activities, activityCategories, activityImages, auditLogs, contentTranslations } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { activityInputSchema } from "@/lib/validation/content";

export async function GET() {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select({ activity: activities, category: activityCategories.slug })
    .from(activities).leftJoin(activityCategories, eq(activities.categoryId, activityCategories.id))
    .orderBy(asc(activities.startsAt));
  const allTranslations = rows.length ? await db.select().from(contentTranslations).where(eq(contentTranslations.entityType, "activity")) : [];
  return Response.json(rows.map(({ activity, category }) => ({ ...activity, category, translations: allTranslations.filter((row) => row.entityId === activity.id) })));
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = activityInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  const [activity] = await db.insert(activities).values({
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
    createdBy: user.id,
    updatedBy: user.id,
  }).returning();
  for (const [locale, fields] of Object.entries(input.translations)) {
    for (const [field, value] of Object.entries(fields)) {
      if (value) await db.insert(contentTranslations).values({ entityType: "activity", entityId: activity.id, field, locale: locale as "en" | "km" | "fr", value });
    }
  }
  if (input.galleryMediaIds?.length) await db.insert(activityImages).values(input.galleryMediaIds.map((mediaId, sortOrder) => ({ activityId: activity.id, mediaId, sortOrder }))).onConflictDoNothing();
  await db.insert(auditLogs).values({ userId: user.id, action: input.status === "published" ? "publish" : "create", entityType: "activity", entityId: activity.id, details: { slug: activity.slug } });
  revalidatePath("/activities");
  revalidatePath(`/activities/${activity.slug}`);
  return Response.json({ id: activity.id, slug: activity.slug }, { status: 201 });
}