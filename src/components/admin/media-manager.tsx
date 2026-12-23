"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ImagePlus, Search, Trash2 } from "lucide-react";

type Asset = { id: string; filename: string; contentType: string; sizeBytes: number; createdAt: string; url: string };

export function MediaManager() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function load(search = "") {
    const response = await fetch(`/api/admin/media${search ? `?q=${encodeURIComponent(search)}` : ""}`);
    if (response.ok) setAssets(await response.json());
  }
  useEffect(() => {
    let active = true;
    fetch("/api/admin/media").then((response) => response.ok ? response.json() : []).then((rows) => { if (active) setAssets(rows); });
    return () => { active = false; };
  }, []);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("");
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/admin/media", { method: "POST", body: form });
    const result = await response.json();
    setMessage(response.ok ? "Image uploaded to the media library." : result.error ?? "Upload failed.");
    if (response.ok) await load(query);
    setBusy(false);
  }
  async function remove(asset: Asset) {
    if (!window.confirm(`Delete ${asset.filename}?`)) return;
    const response = await fetch(`/api/admin/media/${asset.id}`, { method: "DELETE" });
    const result = await response.json();
    if (response.ok) setAssets((current) => current.filter((item) => item.id !== asset.id));
    else setMessage(result.error ?? "The image could not be deleted.");
  }
  return <><div className="admin-page-heading"><div><p className="eyebrow">NEON OBJECT STORAGE</p><h1>Media library</h1><p>Upload and reuse images across pages and activities.</p></div><label className="button button-forest upload-button"><ImagePlus size={17} />{busy ? "Uploading…" : "Upload images"}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => upload(event.target.files?.[0])} disabled={busy} /></label></div><div className="media-toolbar"><label className="search-control"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") load(query); }} placeholder="Search by filename or type" /></label><button className="button button-outline" type="button" onClick={() => load(query)}>Search</button>{message && <span role="status">{message}</span>}</div><div className="media-grid">{assets.map((asset) => <article className="media-asset" key={asset.id}><div className="media-asset-image"><Image src={asset.url} alt={asset.filename} fill sizes="(max-width: 680px) 50vw, 25vw" /></div><div><strong title={asset.filename}>{asset.filename}</strong><small>{asset.contentType} · {(asset.sizeBytes / 1024).toFixed(0)} KB</small></div><button type="button" onClick={() => remove(asset)} aria-label={`Delete ${asset.filename}`}><Trash2 size={16} /></button></article>)}{assets.length === 0 && <p className="empty-admin">Images you upload will be available here.</p>}</div></>;
}