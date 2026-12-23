"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import type { Locale } from "@/lib/db/content";

type Activity = { id: string; slug: string; title: string; summary: string; startsAt: string | null; location: string | null; categorySlug: string | null; imageUrl: string | null };

export function ActivityBrowser({ activities, locale }: { activities: Activity[]; locale: Locale }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = [...new Set(activities.map((activity) => activity.categorySlug).filter((value): value is string => Boolean(value)))];
  const visible = activities.filter((activity) => {
    const matchesText = `${activity.title} ${activity.summary} ${activity.location ?? ""}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (category === "all" || activity.categorySlug === category);
  });

  return <><div className="activity-controls"><label className="search-control"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activities" aria-label="Search activities" /></label><div className="category-controls"><button type="button" className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}>All</button>{categories.map((item) => <button type="button" key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item.replaceAll("-", " ")}</button>)}</div></div><div className="activity-grid">{visible.map((activity) => <Link className="activity-card" key={activity.id} href={`/activities/${activity.slug}?lang=${locale}`}><div className="activity-card-image">{activity.imageUrl ? <Image src={activity.imageUrl} alt="" fill sizes="(max-width: 680px) 84vw, (max-width: 900px) 42vw, 28vw" /> : <div className="activity-image-placeholder" aria-hidden="true">LD</div>}<span>{activity.categorySlug?.replaceAll("-", " ") || "Activity"}</span></div><div className="activity-card-copy"><time>{activity.startsAt ? new Date(activity.startsAt).toLocaleDateString(locale === "km" ? "km-KH" : locale === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Date to be announced"}</time><h2>{activity.title}</h2><p>{activity.summary}</p><span className="text-link">View details <ArrowUpRight size={15} /></span></div></Link>)}</div>{visible.length === 0 && <p className="empty-activities">{activities.length ? "No activities match this search." : "New activities will be announced here."}</p>}</>;
}