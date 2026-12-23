import type { Metadata } from "next";
import { Suspense } from "react";
import { getActiveImpactStatistics, getPublishedGallery, getPublishedPage, getPublishedPrograms, getPublishedTeam, type Locale } from "@/lib/db/content";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";
import { LanguagePicker } from "@/components/public/language-picker";
import { PageSections } from "@/components/public/page-sections";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export const metadata: Metadata = {
  title: "Leng Dei | Play with the Soil",
  description: "A social enterprise in Phnom Penh connecting people with soil, biodiversity, and environmental care.",
  openGraph: { title: "Leng Dei | Play with the Soil", description: "A living classroom in Phnom Penh.", type: "website" },
};

function localeOf(value?: string | string[]): Locale {
  return value === "km" || value === "fr" ? value : "en";
}

export default function Home(props: PageProps<"/">) {
  return <Suspense fallback={<div className="page-loading" aria-label="Loading Leng Dei" />}><HomeContent {...props} /></Suspense>;
}

async function HomeContent({ searchParams }: PageProps<"/">) {
  const query = await searchParams;
  const locale = localeOf(query.lang);
  const [page, programRows, statistics, team, galleries] = await Promise.all([
    getPublishedPage("home", locale),
    getPublishedPrograms(locale),
    getActiveImpactStatistics(locale),
    getPublishedTeam(locale),
    getPublishedGallery(locale),
  ]);
  const storage = programRows.some((item) => item.coverMediaId) ? getStorageClient() : null;
  const programs = await Promise.all(programRows.map(async (program) => {
    let imageUrl: string | null = null;
    if (program.coverMediaId && storage) {
      const { db } = await import("@/lib/db");
      const { mediaAssets } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");
      const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, program.coverMediaId)).limit(1);
      if (asset) {
        const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
        const { GetObjectCommand } = await import("@aws-sdk/client-s3");
        imageUrl = await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: asset.bucketKey }), { expiresIn: 3600 });
      }
    }
    return { ...program, imageUrl };
  }));

  return (
    <>
      <SiteHeader locale={locale} />
      {page ? <PageSections sections={page.sections} locale={locale} programs={programs} statistics={statistics} team={team} galleries={galleries} /> : <main className="empty-state"><p>Leng Dei</p><h1>Website content is being prepared.</h1></main>}
      <SiteFooter locale={locale} />
      <LanguagePicker locale={locale} />
    </>
  );
}
