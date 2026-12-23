import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Suspense } from "react";
import { getActivityBySlug, type Locale } from "@/lib/db/content";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { LanguagePicker } from "@/components/public/language-picker";

export default function ActivityDetail(props: PageProps<"/activities/[slug]">) {
  return (
    <Suspense fallback={<div className="page-loading" />}>
      <ActivityContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}

async function ActivityContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const locale: Locale =
    query.lang === "km" || query.lang === "fr" ? query.lang : "en";
  const activity = await getActivityBySlug(slug, locale);
  if (!activity) notFound();
  return (
    <>
      <SiteHeader locale={locale} />
      <main className="detail-page">
        <Link className="text-link" href={`/activities?lang=${locale}`}>
          <ArrowLeft size={16} /> All activities
        </Link>
        <p className="eyebrow">{activity.category || "LENG DEI ACTIVITY"}</p>
        <h1>{activity.title}</h1>
        <p className="detail-lead">{activity.summary}</p>
        <div className="activity-meta">
          {activity.startsAt && (
            <span>
              <CalendarDays size={16} />
              {new Date(activity.startsAt).toLocaleString(
                locale === "km" ? "km-KH" : locale === "fr" ? "fr-FR" : "en-GB",
                { dateStyle: "long", timeStyle: "short" },
              )}
            </span>
          )}
          {activity.location && (
            <span>
              <MapPin size={16} />
              {activity.location}
            </span>
          )}
        </div>
        {activity.coverUrl && (
          <div className="activity-detail-cover">
            <Image src={activity.coverUrl} alt={activity.title} fill sizes="(max-width: 760px) 84vw, 820px" priority />
          </div>
        )}
        <div className="detail-body">
          <p>{activity.description}</p>
          {activity.registrationInfo && <p>{activity.registrationInfo}</p>}
          {activity.registrationUrl && (
            <a
              className="button button-forest"
              href={activity.registrationUrl}
              target="_blank"
              rel="noreferrer"
            >
              Register <ArrowUpRight size={17} />
            </a>
          )}
        </div>
        {activity.gallery.length > 0 && (
          <section className="activity-detail-gallery">
            <h2>More from this gathering</h2>
            <div>
              {activity.gallery.map((image) => (
                <figure key={image.id}>
                  <Image src={image.url} alt={image.filename} fill sizes="(max-width: 680px) 84vw, 36vw" />
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter locale={locale} />
      <LanguagePicker locale={locale} />
    </>
  );
}
