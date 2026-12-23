"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Plus } from "lucide-react";

type Row = { id: string; slug: string; status: string; startsAt: string | null; category: string | null; translations: { field: string; locale: string; value: string }[] };

export function ActivityManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch("/api/admin/activities").then((response) => response.ok ? response.json() : []).then(setRows).finally(() => setLoading(false)); }, []);
  return <><div className="admin-page-heading"><div><p className="eyebrow">PUBLISHING</p><h1>Activities</h1><p>Create an activity, add photos, and publish it for the community.</p></div><Link className="button button-forest" href="/admin/activities/new"><Plus size={17} />Create activity</Link></div><section className="admin-table-wrap"><div className="admin-table-head"><span>Activity</span><span>Category</span><span>Date</span><span>Status</span><span /></div>{loading ? <p className="empty-admin">Loading activities…</p> : rows.length ? rows.map((row) => <Link className="admin-table-row" href={`/admin/activities/${row.id}`} key={row.id}><strong>{row.translations.find((item) => item.field === "title" && item.locale === "en")?.value || row.slug.replaceAll("-", " ")}</strong><span>{row.category || "Uncategorized"}</span><span>{row.startsAt ? new Date(row.startsAt).toLocaleDateString() : "Date not set"}</span><span className={`status-pill ${row.status}`}>{row.status}</span><ArrowUpRight size={16} /></Link>) : <div className="empty-admin"><Activity size={20} /><p>No activities yet. Create your first one to share what’s happening at Leng Dei.</p></div>}</section></>;
}