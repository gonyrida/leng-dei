import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Suspense } from "react";
import { getPublishedPrograms, type Locale } from "@/lib/db/content";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { LanguagePicker } from "@/components/public/language-picker";

export default function ProgramDetail(props: PageProps<"/programs/[slug]">) {
  return <Suspense fallback={<div className="page-loading" />}><ProgramContent params={props.params} searchParams={props.searchParams} /></Suspense>;
}

async function ProgramContent({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string | string[] }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const locale: Locale = query.lang === "km" || query.lang === "fr" ? query.lang : "en";
  const programs = await getPublishedPrograms(locale);
  const program = programs.find((item) => item.slug === slug);
  if (!program) notFound();
  return <><SiteHeader locale={locale} /><main className="detail-page"><Link className="text-link" href={`/programs?lang=${locale}`}><ArrowLeft size={16} /> All programs</Link><p className="eyebrow">LENG DEI · PROGRAM</p><h1>{program.title}</h1><p className="detail-lead">{program.summary}</p><div className="detail-body"><p>{program.description}</p><Link className="button button-forest" href={`/contact?lang=${locale}`}>Ask about this program <ArrowUpRight size={17} /></Link></div></main><SiteFooter locale={locale} /><LanguagePicker locale={locale} /></>;
}