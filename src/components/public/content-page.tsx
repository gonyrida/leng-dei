import { notFound } from "next/navigation";
import { getPublishedPage, getPublishedPrograms, getActiveImpactStatistics, getPublishedTeam, getPublishedGallery, type Locale } from "@/lib/db/content";
import { PageSections } from "@/components/public/page-sections";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { LanguagePicker } from "@/components/public/language-picker";
import { InquiryForm } from "@/components/public/inquiry-form";

function localeOf(value?: string | string[]): Locale {
  return value === "km" || value === "fr" ? value : "en";
}

export async function ContentPage({ slug, searchParams }: { slug: string; searchParams: Promise<{ lang?: string | string[] }> }) {
  const locale = localeOf((await searchParams).lang);
  const [page, programs, statistics, team, galleries] = await Promise.all([
    getPublishedPage(slug, locale),
    getPublishedPrograms(locale),
    getActiveImpactStatistics(locale),
    getPublishedTeam(locale),
    getPublishedGallery(locale),
  ]);
  if (!page) notFound();
  return <><SiteHeader locale={locale} background={slug === "contact" || slug === "our-space" ? "#1C2921" : undefined} /><PageSections sections={page.sections} locale={locale} programs={programs} statistics={statistics} team={team} galleries={galleries} />{slug === "contact" && <section className="inquiry-section section-wrap"><div><p className="eyebrow">SEND AN INQUIRY</p><h2>Tell us what you have in mind.</h2><p>We will get back to you by email.</p></div><InquiryForm /></section>}<SiteFooter locale={locale} /><LanguagePicker locale={locale} /></>;
}