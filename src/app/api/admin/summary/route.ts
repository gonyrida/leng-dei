import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { activities, inquiries, pages } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const now = new Date();
  const [[pageCount], [activityCount], [upcomingCount], [draftCount], [inquiryCount], recentPages, recentActivities] = await Promise.all([
    db.select({ value: count() }).from(pages).where(eq(pages.status, "published")),
    db.select({ value: count() }).from(activities),
    db.select({ value: count() }).from(activities).where(and(eq(activities.status, "published"), gte(activities.startsAt, now))),
    db.select({ value: count() }).from(activities).where(eq(activities.status, "draft")),
    db.select({ value: count() }).from(inquiries).where(eq(inquiries.status, "unread")),
    db.select({ id: pages.id, slug: pages.slug, updatedAt: pages.updatedAt }).from(pages).orderBy(pages.updatedAt).limit(4),
    db.select({ id: activities.id, slug: activities.slug, status: activities.status, updatedAt: activities.updatedAt }).from(activities).orderBy(activities.updatedAt).limit(4),
  ]);
  return Response.json({ publishedPages: pageCount.value, activities: activityCount.value, upcomingActivities: upcomingCount.value, draftActivities: draftCount.value, unreadInquiries: inquiryCount.value, recentUpdates: [...recentPages.map((row) => ({ ...row, type: "page" })), ...recentActivities.map((row) => ({ ...row, type: "activity" }))].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 6) });
}