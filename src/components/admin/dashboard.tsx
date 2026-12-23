"use client";

import Link from "next/link";
import { Activity, ArrowRight, FileText, Mail, Plus, Sprout } from "lucide-react";
import { useEffect, useState } from "react";

type Summary = { publishedPages: number; activities: number; upcomingActivities: number; draftActivities: number; unreadInquiries: number; recentUpdates: { id: string; type: string; slug: string; updatedAt: string; status?: string }[] };

export function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  useEffect(() => { fetch("/api/admin/summary").then((response) => response.ok ? response.json() : null).then(setSummary).catch(() => setSummary(null)); }, []);
  const metrics = [
    { label: "Published pages", value: summary?.publishedPages, icon: FileText, color: "green" },
    { label: "Activities", value: summary?.activities, icon: Activity, color: "orange" },
    { label: "Upcoming", value: summary?.upcomingActivities, icon: Sprout, color: "blue" },
    { label: "Unread inquiries", value: summary?.unreadInquiries, icon: Mail, color: "red" },
  ];
  return <><div className="admin-page-heading"><div><p className="eyebrow">TUESDAY · PHNOM PENH</p><h1>Good morning.</h1><p>Your garden website, at a glance.</p></div><Link className="button button-forest" href="/admin/activities/new"><Plus size={17} />Create activity</Link></div><div className="dashboard-metrics">{metrics.map(({ label, value, icon: Icon, color }) => <div className="metric" key={label}><span className={`metric-icon ${color}`}><Icon size={18} /></span><span>{label}</span><strong>{value ?? "—"}</strong></div>)}</div><div className="dashboard-lower"><section className="updates-panel"><div className="panel-heading"><div><p className="eyebrow">RECENT CHANGES</p><h2>Recent updates</h2></div><Link href="/admin/pages">All content <ArrowRight size={15} /></Link></div>{summary?.recentUpdates.length ? summary.recentUpdates.map((row) => <div className="update-row" key={`${row.type}-${row.id}`}><span className={`update-type ${row.type}`}>{row.type}</span><strong>{row.slug.replaceAll("-", " ")}</strong><span>{new Date(row.updatedAt).toLocaleDateString()}</span></div>) : <p className="empty-admin">Updates will appear here as you manage content.</p>}</section><section className="quick-panel"><p className="eyebrow">QUICK ACTIONS</p><h2>What would you like to update?</h2><Link href="/admin/pages/new"><span className="quick-icon"><FileText size={17} /></span><span><strong>Edit a page</strong><small>Update a section or page details</small></span><ArrowRight size={16} /></Link><Link href="/admin/activities/new"><span className="quick-icon"><Activity size={17} /></span><span><strong>Publish an activity</strong><small>Share something coming up</small></span><ArrowRight size={16} /></Link><Link href="/admin/inquiries"><span className="quick-icon"><Mail size={17} /></span><span><strong>Review inquiries</strong><small>{summary?.unreadInquiries ?? 0} waiting for a reply</small></span><ArrowRight size={16} /></Link></section></div></>;
}