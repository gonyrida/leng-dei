"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ImagePlus, Plus, Save, Trash2 } from "lucide-react";

type Kind = "programs" | "team" | "statistics" | "gallery" | "navigation";
type Field = {
  key: string;
  label: string;
  placeholder?: string;
  multiline?: boolean;
};
type RecordRow = {
  id: string;
  slug?: string;
  key?: string;
  value?: string;
  href?: string;
  active?: boolean;
  visible?: boolean;
  placement?: string;
  imageMediaId?: string | null;
  translations: { locale: string; field: string; value: string }[];
};
const config: Record<
  Kind,
  {
    heading: string;
    description: string;
    path: string;
    localized: Field[];
    base: Field[];
  }
> = {
  programs: {
    heading: "Programs",
    description: "Manage programs and offerings shown on the public website.",
    path: "programs",
    localized: [
      { key: "title", label: "Program name" },
      { key: "summary", label: "Short description", multiline: true },
      { key: "description", label: "Full description", multiline: true },
    ],
    base: [
      { key: "slug", label: "URL slug", placeholder: "food-garden-school" },
      { key: "sortOrder", label: "Order" },
    ],
  },
  team: {
    heading: "Team",
    description:
      "Add and update team profiles. Only verified information is shown publicly.",
    path: "team",
    localized: [
      { key: "name", label: "Name" },
      { key: "position", label: "Position" },
      { key: "description", label: "Description", multiline: true },
    ],
    base: [{ key: "sortOrder", label: "Order" }],
  },
  statistics: {
    heading: "Impact statistics",
    description: "Edit the values and translated labels used on the website.",
    path: "statistics",
    localized: [{ key: "label", label: "Label" }],
    base: [
      { key: "key", label: "Internal key", placeholder: "garden_visitors" },
      { key: "value", label: "Value", placeholder: "0" },
      { key: "sortOrder", label: "Order" },
    ],
  },
  gallery: {
    heading: "Gallery albums",
    description: "Create albums, then add images from your media library.",
    path: "gallery",
    localized: [
      { key: "title", label: "Album name" },
      { key: "description", label: "Description", multiline: true },
    ],
    base: [{ key: "slug", label: "URL slug", placeholder: "garden-life" }],
  },
  navigation: {
    heading: "Navigation",
    description: "Manage links shown in the public header and footer.",
    path: "navigation",
    localized: [{ key: "label", label: "Link label" }],
    base: [
      {
        key: "href",
        label: "URL",
        placeholder: "/about or https://example.org",
      },
      { key: "placement", label: "Placement", placeholder: "header" },
      { key: "sortOrder", label: "Order" },
    ],
  },
};
const locales = [
  { code: "en", label: "English" },
  { code: "km", label: "Khmer" },
  { code: "fr", label: "French" },
] as const;

export function StructuredManager({ kind }: { kind: Kind }) {
  const settings = config[kind];
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [locale, setLocale] = useState<"en" | "km" | "fr">("en");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState("");
  async function load() {
    const response = await fetch(`/api/admin/${settings.path}`);
    if (response.ok) setRows(await response.json());
    setLoading(false);
  }
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/${settings.path}`)
      .then(async (response) => ({
        ok: response.ok,
        rows: response.ok ? ((await response.json()) as RecordRow[]) : [],
      }))
      .then(({ ok, rows }) => {
        if (!active) return;
        if (ok) setRows(rows);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settings.path]);
  function edit(row?: RecordRow) {
    setActiveId(row?.id ?? null);
    const next: Record<string, string> = {};
    for (const field of [...settings.base, ...settings.localized]) {
      const current = row?.translations.find(
        (item) => item.locale === locale && item.field === field.key,
      )?.value;
      next[field.key] =
        current ??
        (field.key === "slug"
          ? (row?.slug ?? "")
          : field.key === "key"
            ? (row?.key ?? "")
            : field.key === "value"
              ? (row?.value ?? "")
              : field.key === "href"
                ? (row?.href ?? "")
                : field.key === "placement"
                  ? (row?.placement ?? "header")
                  : "");
    }
    if (kind === "team") next.imageMediaId = row?.imageMediaId ?? "";
    setValues(next);
  }
  async function uploadProfilePhoto(file?: File) {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.set("file", file);
    const response = await fetch("/api/admin/media", { method: "POST", body: formData });
    const asset = await response.json();
    if (response.ok) {
      setValues((current) => ({ ...current, imageMediaId: asset.id }));
      setProfileImageUrl(asset.url);
      setMessage("Profile image uploaded.");
    } else setMessage(asset.error ?? "Image upload failed.");
    setUploading(false);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const body = {
      ...values,
      locale,
      active: true,
      visible: true,
      sortOrder: Number(values.sortOrder || 0),
    };
    const response = await fetch(
      activeId
        ? `/api/admin/${settings.path}/${activeId}`
        : `/api/admin/${settings.path}`,
      {
        method: activeId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    const result = await response.json();
    if (!response.ok) {
      setMessage(result.error ?? "The item could not be saved.");
      return;
    }
    setMessage("Changes saved.");
    setActiveId(null);
    setValues({});
    await load();
  }
  async function remove(row: RecordRow) {
    if (!window.confirm("Delete this item?")) return;
    const response = await fetch(`/api/admin/${settings.path}/${row.id}`, {
      method: "DELETE",
    });
    if (response.ok)
      setRows((current) => current.filter((item) => item.id !== row.id));
    else setMessage("The item could not be deleted.");
  }
  const titleOf = (row: RecordRow) =>
    row.translations.find(
      (item) =>
        item.locale === "en" && ["title", "name", "label"].includes(item.field),
    )?.value ||
    row.slug ||
    row.key ||
    row.href ||
    row.id;
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">CONTENT MANAGEMENT</p>
          <h1>{settings.heading}</h1>
          <p>{settings.description}</p>
        </div>
        <button
          className="button button-forest"
          type="button"
          onClick={() => edit()}
        >
          <Plus size={16} />
          Add {settings.heading.replace(/s$/, "").toLowerCase()}
        </button>
      </div>
      <div className="structured-layout">
        <section className="admin-table-wrap">
          {loading ? (
            <p className="empty-admin">Loading…</p>
          ) : rows.length ? (
            rows.map((row) => (
              <div className="structured-row" key={row.id}>
                <div>
                  <strong>{titleOf(row)}</strong>
                  <small>{row.slug || row.key || row.href}</small>
                </div>
                <span
                  className={`status-pill ${row.active === false || row.visible === false ? "draft" : "published"}`}
                >
                  {row.active === false || row.visible === false
                    ? "hidden"
                    : "active"}
                </span>
                <button type="button" onClick={() => edit(row)}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(row)}
                  aria-label="Delete item"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          ) : (
            <p className="empty-admin">No items yet.</p>
          )}
        </section>
        {values &&
          Object.keys(values).length >= 0 &&
          (activeId || message || rows.length >= 0) && (
            <form className="editor-panel structured-form" onSubmit={save}>
              <div className="panel-heading">
                <div>
                  <h2>{activeId ? "Edit item" : "New item"}</h2>
                </div>
              </div>
              <div className="locale-tabs compact">
                {locales.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    className={locale === item.code ? "active" : ""}
                    onClick={() => {
                      setLocale(item.code);
                      if (activeId) {
                        const row = rows.find(
                          (current) => current.id === activeId,
                        );
                        if (row) edit(row);
                      }
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {[...settings.base, ...settings.localized].map((field) => (
                <label key={field.key}>
                  {field.label}
                  {field.multiline ? (
                    <textarea
                      rows={3}
                      value={values[field.key] ?? ""}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  ) : (
                    <input
                      value={values[field.key] ?? ""}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                    />
                  )}
                </label>
              ))}
              {kind === "team" && (
                <>
                  <label className="upload-zone profile-upload">
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => uploadProfilePhoto(event.target.files?.[0])} />
                    <span><ImagePlus size={19} />{uploading ? "Uploading…" : "Upload profile photo"}</span>
                  </label>
                  {profileImageUrl && <Image className="profile-image-preview" src={profileImageUrl} alt="Team profile preview" width={360} height={260} />}
                </>
              )}
              {message && (
                <p className="form-feedback" role="status">
                  {message}
                </p>
              )}
              <div className="form-actions">
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => {
                    setActiveId(null);
                    setValues({});
                  }}
                >
                  Cancel
                </button>
                <button className="button button-forest" type="submit">
                  <Save size={15} />
                  Save
                </button>
              </div>
            </form>
          )}
      </div>
    </>
  );
}
