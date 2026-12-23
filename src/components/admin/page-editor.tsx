"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

type Locale = "en" | "km" | "fr";
type SectionType =
  | "hero"
  | "text"
  | "image"
  | "image_text"
  | "gallery"
  | "statistics"
  | "team"
  | "activities"
  | "programs"
  | "call_to_action";
type Section = {
  type: SectionType;
  sortOrder: number;
  enabled: boolean;
  data: Record<string, unknown>;
  translations: Partial<Record<Locale, Record<string, string>>>;
};
type PageData = {
  id: string;
  slug: string;
  status: "draft" | "published";
  seoTitle: string | null;
  seoDescription: string | null;
  sections: (Section & {
    id: string;
    translations: { locale: Locale; field: string; value: string }[];
  })[];
};
const languages: { code: Locale; label: string }[] = [
  { code: "en", label: "English" },
  { code: "km", label: "Khmer" },
  { code: "fr", label: "French" },
];
const sectionTypes: { type: SectionType; label: string }[] = [
  { type: "hero", label: "Hero" },
  { type: "text", label: "Text" },
  { type: "image", label: "Image" },
  { type: "image_text", label: "Image and text" },
  { type: "gallery", label: "Gallery" },
  { type: "statistics", label: "Statistics" },
  { type: "team", label: "Team members" },
  { type: "activities", label: "Activity cards" },
  { type: "programs", label: "Program cards" },
  { type: "call_to_action", label: "Call to action" },
];

function newSection(type: SectionType): Section {
  return {
    type,
    sortOrder: 0,
    enabled: true,
    data: {},
    translations: {
      en: { title: "", body: "" },
      km: { title: "", body: "" },
      fr: { title: "", body: "" },
    },
  };
}

export function PageEditor({ pageId }: { pageId?: string }) {
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  const [locale, setLocale] = useState<Locale>("en");
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState(pageId);
  const [loading, setLoading] = useState(Boolean(pageId));

  useEffect(() => {
    if (!pageId) return;
    fetch(`/api/admin/pages/${pageId}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((page: PageData | null) => {
        if (!page) {
          setError("This page could not be loaded.");
          return;
        }
        setSlug(page.slug);
        setStatus(page.status);
        setSeoTitle(page.seoTitle ?? "");
        setSeoDescription(page.seoDescription ?? "");
        setSections(
          page.sections.map((section) => ({
            type: section.type,
            sortOrder: section.sortOrder,
            enabled: section.enabled,
            data: section.data,
            translations: section.translations.reduce<Section["translations"]>(
              (copy, item) => {
                copy[item.locale] = {
                  ...copy[item.locale],
                  [item.field]: item.value,
                };
                return copy;
              },
              {},
            ),
          })),
        );
      })
      .finally(() => setLoading(false));
  }, [pageId]);

  function updateSection(index: number, patch: Partial<Section>) {
    setSections((current) =>
      current.map((section, position) =>
        position === index ? { ...section, ...patch } : section,
      ),
    );
  }
  function updateTranslation(index: number, field: string, value: string) {
    const section = sections[index];
    updateSection(index, {
      translations: {
        ...section.translations,
        [locale]: { ...section.translations[locale], [field]: value },
      },
    });
  }
  function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= sections.length) return;
    setSections((current) => {
      const result = [...current];
      [result[index], result[next]] = [result[next], result[index]];
      return result;
    });
  }

  async function save(nextStatus: "draft" | "published" = status) {
    setError("");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError("Add a lowercase URL slug using letters, numbers, and hyphens.");
      return;
    }
    const payload = {
      slug,
      status: nextStatus,
      seoTitle,
      seoDescription,
      sections: sections.map((section, sortOrder) => ({
        ...section,
        sortOrder,
      })),
    };
    const response = await fetch(
      savedId ? `/api/admin/pages/${savedId}` : "/api/admin/pages",
      {
        method: savedId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const result = await response.json();
    if (!response.ok) {
      setError(
        typeof result.error === "string"
          ? result.error
          : "The page could not be saved.",
      );
      return;
    }
    setStatus(nextStatus);
    if (!savedId) {
      setSavedId(result.id);
      window.history.replaceState(null, "", `/admin/pages/${result.id}`);
    }
    setError(
      nextStatus === "published"
        ? "Page published. Your website now shows the latest content."
        : "Draft saved.",
    );
  }

  if (loading) return <p className="empty-admin">Loading page…</p>;
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <Link className="back-link" href="/admin/pages">
            <ArrowLeft size={15} /> Pages
          </Link>
          <p className="eyebrow">SECTION EDITOR</p>
          <h1>{pageId ? "Edit page" : "Create page"}</h1>
          <p>
            Build your page with reusable blocks. Empty translations stay
            untouched.
          </p>
        </div>
        <div className="heading-actions">
          {savedId && (
            <Link
              className="icon-text-link"
              href={`/admin/pages/${savedId}/preview`}
            >
              <Eye size={16} />
              Preview
            </Link>
          )}
          <button
            className="button button-outline"
            type="button"
            onClick={() => save("draft")}
          >
            <Save size={16} />
            Save draft
          </button>
          <button
            className="button button-forest"
            type="button"
            onClick={() => save("published")}
          >
            Publish page
          </button>
        </div>
      </div>
      <div className="page-editor-settings">
        <label>
          Page title
          <input
            value={seoTitle}
            onChange={(event) => setSeoTitle(event.target.value)}
            placeholder="A clear search title"
          />
        </label>
        <label>
          URL slug
          <input
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="about-leng-dei"
          />
        </label>
        <label className="seo-description">
          Search description
          <textarea
            value={seoDescription}
            onChange={(event) => setSeoDescription(event.target.value)}
            rows={2}
            placeholder="A short summary for search results"
          />
        </label>
      </div>
      <div className="page-blocks-heading">
        <div>
          <h2>
            Page sections <span>{sections.length}</span>
          </h2>
          <p>Use the arrows to change the order shown on your site.</p>
        </div>
        <div
          className="locale-tabs compact"
          role="tablist"
          aria-label="Section language"
        >
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              className={locale === language.code ? "active" : ""}
              onClick={() => setLocale(language.code)}
              role="tab"
              aria-selected={locale === language.code}
            >
              {language.label}
              <span
                className={
                  sections.some((section) =>
                    Object.values(
                      section.translations[language.code] ?? {},
                    ).some(Boolean),
                  )
                    ? "translation-dot ready"
                    : "translation-dot"
                }
              />
            </button>
          ))}
        </div>
      </div>
      <div className="page-blocks">
        {sections.map((section, index) => (
          <section
            className={`section-editor ${section.enabled ? "" : "disabled"}`}
            key={`${section.type}-${index}`}
          >
            <div className="section-editor-top">
              <span className="block-grip">
                {String(index + 1).padStart(2, "0")}
              </span>
              <select
                value={section.type}
                onChange={(event) =>
                  updateSection(index, {
                    type: event.target.value as SectionType,
                  })
                }
              >
                {sectionTypes.map((option) => (
                  <option value={option.type} key={option.type}>
                    {option.label}
                  </option>
                ))}
              </select>
              <div className="section-actions">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  aria-label="Move section up"
                  disabled={index === 0}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  aria-label="Move section down"
                  disabled={index === sections.length - 1}
                >
                  <ArrowDown size={16} />
                </button>
                <label className="visibility-control">
                  <input
                    type="checkbox"
                    checked={section.enabled}
                    onChange={(event) =>
                      updateSection(index, { enabled: event.target.checked })
                    }
                  />
                  Visible
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setSections((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                  aria-label="Remove section"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="section-fields">
              <label>
                Heading
                <input
                  value={section.translations[locale]?.title ?? ""}
                  onChange={(event) =>
                    updateTranslation(index, "title", event.target.value)
                  }
                  placeholder={`${languages.find((item) => item.code === locale)?.label} heading`}
                />
              </label>
              <label>
                Body
                <textarea
                  value={section.translations[locale]?.body ?? ""}
                  onChange={(event) =>
                    updateTranslation(index, "body", event.target.value)
                  }
                  rows={3}
                  placeholder="Supporting copy"
                />
              </label>
              <label>
                Section label
                <input
                  value={String(section.data.tag ?? "")}
                  onChange={(event) =>
                    updateSection(index, {
                      data: { ...section.data, tag: event.target.value },
                    })
                  }
                  placeholder="Optional eyebrow"
                />
              </label>
              {["hero", "image", "image_text"].includes(section.type) && (
                <label>
                  Image URL
                  <input
                    value={String(section.data.image ?? "")}
                    onChange={(event) =>
                      updateSection(index, {
                        data: { ...section.data, image: event.target.value },
                      })
                    }
                    placeholder="Upload through Media or paste an image URL"
                  />
                </label>
              )}
              {section.type === "gallery" && (
                <label>
                  Album slug
                  <input
                    value={String(section.data.albumSlug ?? "")}
                    onChange={(event) =>
                      updateSection(index, {
                        data: { ...section.data, albumSlug: event.target.value },
                      })
                    }
                    placeholder="garden-life"
                  />
                </label>
              )}
            </div>
          </section>
        ))}
      </div>
      <div className="add-section">
        <select
          id="new-section-type"
          defaultValue="text"
          aria-label="Choose a section type"
        >
          {sectionTypes.map((option) => (
            <option value={option.type} key={option.type}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          className="button button-outline"
          type="button"
          onClick={() => {
            const select = document.getElementById(
              "new-section-type",
            ) as HTMLSelectElement;
            setSections((current) => [
              ...current,
              newSection(select.value as SectionType),
            ]);
          }}
        >
          <Plus size={16} />
          Add section
        </button>
      </div>
      {error && (
        <p
          className={
            error.includes("published") || error.includes("saved")
              ? "form-feedback"
              : "form-error"
          }
          role="status"
        >
          {error}
        </p>
      )}
    </>
  );
}
