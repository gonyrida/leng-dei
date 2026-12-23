import { Suspense } from "react";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getPublishedActivities, type Locale } from "@/lib/db/content";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";
import { ActivityBrowser } from "@/components/public/activity-browser";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { LanguagePicker } from "@/components/public/language-picker";

export const metadata = { title: "Activities", description: "Upcoming and past activities at Leng Dei." };

export default function ActivitiesPage(props: PageProps<"/activities">) {
  return <Suspense fallback={<div className="page-loading" />}><ActivitiesContent searchParams={props.searchParams} /></Suspense>;
}

async function ActivitiesContent({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const query = await searchParams;
  const locale: Locale = query.lang === "km" || query.lang === "fr" ? query.lang : "en";
  const rows = await getPublishedActivities(locale);
  const storage = rows.some((item) => item.coverMediaId) ? getStorageClient() : null;
  const activities = await Promise.all(rows.map(async (activity) => {
    let imageUrl: string | null = null;
    if (activity.coverMediaId && storage) {
      const { db } = await import("@/lib/db");
      const { mediaAssets } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");
      const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, activity.coverMediaId)).limit(1);
      if (asset) imageUrl = await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: asset.bucketKey }), { expiresIn: 3600 });
    }
    return { ...activity, startsAt: activity.startsAt?.toISOString() ?? null, imageUrl };
  }));
  return <><SiteHeader locale={locale} background="#1C2921" /><main className="catalog-page activity-page"><div className="catalog-heading"><p className="eyebrow">IN THE GARDEN</p><h1>Come learn with us.</h1><p>Gatherings, workshops, and time with the soil.</p></div><ActivityBrowser activities={activities} locale={locale} /></main><SiteFooter locale={locale} /><LanguagePicker locale={locale} /></>;
}