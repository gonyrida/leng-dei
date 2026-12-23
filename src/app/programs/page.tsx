import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Suspense } from "react";
import { getPublishedPrograms, type Locale } from "@/lib/db/content";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { LanguagePicker } from "@/components/public/language-picker";

export const metadata = { title: "Programs & Offerings", description: "Gardens, workshops, learning and community at Leng Dei." };

export default function ProgramsPage(props: PageProps<"/programs">) {
  return <Suspense fallback={<div className="page-loading" />}><ProgramsContent searchParams={props.searchParams} /></Suspense>;
}

async function ProgramsContent({ searchParams }: { searchParams: Promise<{ lang?: string | string[] }> }) {
  const query = await searchParams;
  const locale: Locale = query.lang === "km" || query.lang === "fr" ? query.lang : "en";
  const rows = await getPublishedPrograms(locale);
  const storage = rows.some((item) => item.coverMediaId) ? getStorageClient() : null;
  const programs = await Promise.all(rows.map(async (program) => {
    let imageUrl: string | null = null;
    if (program.coverMediaId && storage) {
      const { db } = await import("@/lib/db");
      const { mediaAssets } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");
      const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, program.coverMediaId)).limit(1);
      if (asset) imageUrl = await (await import("@aws-sdk/s3-request-presigner")).getSignedUrl(storage, new (await import("@aws-sdk/client-s3")).GetObjectCommand({ Bucket: uploadsBucket, Key: asset.bucketKey }), { expiresIn: 3600 });
    }
    return { ...program, imageUrl };
  }));
  return <><SiteHeader locale={locale} background="#1C2921" /><main className="catalog-page"><div className="catalog-heading"><p className="eyebrow">PROGRAMS & OFFERINGS</p><h1>Learning starts with the soil.</h1><p>Every program is an invitation to grow, notice, and care for the living world.</p></div><div className="activity-grid">{programs.map((program) => <Link className="activity-card" key={program.id} href={`/programs/${program.slug}?lang=${locale}`}><div className="activity-card-image">{program.imageUrl ? <Image src={program.imageUrl} alt="" fill sizes="(max-width: 680px) 84vw, (max-width: 900px) 42vw, 28vw" /> : <div className="activity-image-placeholder" aria-hidden="true">LD</div>}<span>Program</span></div><div className="activity-card-copy"><h2>{program.title}</h2><p>{program.summary}</p><span className="text-link">View details <ArrowUpRight size={15} /></span></div></Link>)}</div></main><SiteFooter locale={locale} /><LanguagePicker locale={locale} /></>;
}
