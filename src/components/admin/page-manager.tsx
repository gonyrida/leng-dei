"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, FileText, Plus, Trash2 } from "lucide-react";

type PageRow = { id: string; slug: string; status: string; updatedAt: string; seoTitle: string | null };

export function PageManager() {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/admin/pages").then(async (response) => ({ ok: response.ok, rows: response.ok ? await response.json() as PageRow[] : [] })).then(({ ok, rows }) => {
      if (!active) return;
      if (ok) setPages(rows);
      else setError("Pages could not be loaded.");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);
  async function remove(page: PageRow) {
    if (!window.confirm(`Delete “${page.slug}”? This cannot be undone.`)) return;
    const response = await fetch(`/api/admin/pages/${page.id}`, { method: "DELETE" });
    if (response.ok) setPages((current) => current.filter((item) => item.id !== page.id));
    else setError("The page could not be deleted.");
  }
  return <><div className="admin-page-heading"><div><p className="eyebrow">WEBSITE CONTENT</p><h1>Pages</h1><p>Edit the stories and sections that make up your website.</p></div><Link className="button button-forest" href="/admin/pages/new"><Plus size={17} />Create page</Link></div><section className="admin-table-wrap"><div className="admin-table-head pages-head"><span>Page</span><span>Last updated</span><span>Status</span><span /></div>{error && <p className="form-error">{error}</p>}{loading ? <p className="empty-admin">Loading pages…</p> : pages.length ? pages.map((page) => <div className="admin-table-row page-row" key={page.id}><Link href={`/admin/pages/${page.id}`} className="page-row-main"><FileText size={17} /><span><strong>{page.seoTitle || page.slug.replaceAll("-", " ")}</strong><small>/{page.slug === "home" ? "" : page.slug}</small></span></Link><span>{new Date(page.updatedAt).toLocaleDateString()}</span><span className={`status-pill ${page.status}`}>{page.status}</span><div className="row-actions"><Link href={page.slug === "home" ? "/" : `/${page.slug}`} target="_blank" aria-label="Open public page"><ArrowUpRight size={16} /></Link><button type="button" onClick={() => remove(page)} aria-label={`Delete ${page.slug}`}><Trash2 size={16} /></button></div></div>) : <div className="empty-admin"><FileText size={20} /><p>No pages have been created.</p></div>}</section></>;
}