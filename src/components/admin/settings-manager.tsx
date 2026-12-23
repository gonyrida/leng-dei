"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";

const fields = [
  { key: "website_name", label: "Website name" },
  { key: "contact_email", label: "Contact email", type: "email" },
  { key: "telegram_url", label: "Telegram link", type: "url" },
  { key: "facebook_url", label: "Facebook link", type: "url" },
  { key: "instagram_url", label: "Instagram link", type: "url" },
  { key: "maps_url", label: "Google Maps link", type: "url" },
  { key: "default_seo_title", label: "Default SEO title" },
  { key: "default_seo_description", label: "Default SEO description", multiline: true },
  { key: "logo_url", label: "Logo image URL", type: "url" },
  { key: "favicon_url", label: "Favicon URL", type: "url" },
];

export function SettingsManager() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  useEffect(() => {
    fetch("/api/admin/settings").then(async (response) => {
      if (!response.ok) { setMessage("Only Super Admins can manage website settings."); return; }
      const rows = await response.json() as { key: string; value: unknown }[];
      setValues(Object.fromEntries(rows.map((row) => [row.key, typeof row.value === "string" ? row.value : JSON.stringify(row.value)])));
    }).finally(() => setLoading(false));
  }, []);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ settings: fields.map(({ key }) => ({ key, value: values[key] ?? "" })) }) });
    const result = await response.json();
    setMessage(response.ok ? "Website settings saved." : result.error ?? "Settings could not be saved.");
  }
  if (loading) return <p className="empty-admin">Loading website settings…</p>;
  return <><div className="admin-page-heading"><div><p className="eyebrow">WEBSITE CONFIGURATION</p><h1>Settings</h1><p>Manage your organization details and default search information.</p></div></div><form className="settings-form" onSubmit={save}><section className="editor-panel"><div className="panel-heading"><div><h2>Organization</h2><p>These details appear across the public website.</p></div></div><div className="settings-grid">{fields.slice(0, 6).map((field) => <label key={field.key}>{field.label}<input type={field.type ?? "text"} value={values[field.key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} /></label>)}</div></section><section className="editor-panel"><div className="panel-heading"><div><h2>Search & appearance</h2><p>Default information used when a page has no custom SEO fields.</p></div></div><div className="settings-grid">{fields.slice(6).map((field) => <label className={field.multiline ? "full-field" : ""} key={field.key}>{field.label}{field.multiline ? <textarea rows={3} value={values[field.key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} /> : <input type={field.type ?? "text"} value={values[field.key] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />}</label>)}</div></section><section className="editor-panel language-settings"><div className="panel-heading"><div><h2>Languages</h2><p>English, Khmer, and French are available for public content.</p></div></div><span className="language-chip">EN · English</span><span className="language-chip">KH · Khmer</span><span className="language-chip">FR · French</span></section><div className="form-actions">{message && <p role="status">{message}</p>}<button className="button button-forest" type="submit"><Save size={16} />Save settings</button></div></form></>;
}