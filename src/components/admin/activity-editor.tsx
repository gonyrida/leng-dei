"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { ArrowLeft, ImagePlus, Save } from "lucide-react";
import { activityInputSchema } from "@/lib/validation/content";
import type { z } from "zod";

type FormValues = z.infer<typeof activityInputSchema>;
type Category = { id: string; slug: string };
type Translation = { field: string; locale: string; value: string };
type GalleryImage = { id: string; filename: string; url: string };
const locales = [
  { code: "en", label: "English" },
  { code: "km", label: "Khmer" },
  { code: "fr", label: "French" },
] as const;

function emptyValues(): FormValues {
  return {
    slug: "",
    status: "draft",
    categoryId: null,
    startsAt: null,
    endsAt: null,
    scheduledAt: null,
    location: "",
    registrationUrl: "",
    registrationInfo: "",
    coverMediaId: null,
    galleryMediaIds: [],
    translations: {
      en: { title: "", summary: "", description: "" },
      km: { title: "", summary: "", description: "" },
      fr: { title: "", summary: "", description: "" },
    },
  };
}

function localDateTime(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export function ActivityEditor({ activityId }: { activityId?: string }) {
  const router = useRouter();
  const [locale, setLocale] = useState<"en" | "km" | "fr">("en");
  const [categories, setCategories] = useState<Category[]>([]);
  const [uploading, setUploading] = useState(false);
  const [coverUrl, setCoverUrl] = useState("");
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [message, setMessage] = useState("");
  const form = useForm<FormValues>({
    resolver: zodResolver(activityInputSchema),
    defaultValues: emptyValues(),
  });
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;
  const translations = useWatch({
    control: form.control,
    name: "translations",
  });
  const status = useWatch({ control: form.control, name: "status" });

  useEffect(() => {
    fetch("/api/admin/categories")
      .then((response) => (response.ok ? response.json() : []))
      .then(setCategories);
    if (!activityId) return;
    fetch(`/api/admin/activities/${activityId}`)
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (row: (FormValues & { translations: Translation[]; coverUrl?: string; gallery?: GalleryImage[] }) | null) => {
          if (!row) return;
          const values = emptyValues();
          Object.assign(values, row);
          values.startsAt = localDateTime(row.startsAt);
          values.endsAt = localDateTime(row.endsAt);
          values.scheduledAt = localDateTime(row.scheduledAt);
          setCoverUrl(row.coverUrl ?? "");
          setGalleryImages(row.gallery ?? []);
          for (const translation of row.translations) {
            if (
              translation.locale === "en" ||
              translation.locale === "km" ||
              translation.locale === "fr"
            ) {
              const translatedFields = values.translations[translation.locale];
              if (translatedFields)
                translatedFields[
                  translation.field as "title" | "summary" | "description"
                ] = translation.value;
            }
          }
          form.reset(values);
        },
      );
  }, [activityId, form]);

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/admin/media", { method: "POST", body });
    const asset = await response.json();
    if (response.ok) {
      setValue("coverMediaId", asset.id, { shouldDirty: true });
      setCoverUrl(asset.url ?? "");
      setMessage("Cover photo uploaded.");
    } else setMessage(asset.error ?? "Upload failed.");
    setUploading(false);
  }

  async function uploadGallery(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    const uploads = await Promise.all([...files].map(async (file) => {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/media", { method: "POST", body });
      return response.ok ? await response.json() as GalleryImage : null;
    }));
    const added = uploads.filter((asset): asset is GalleryImage => asset !== null);
    if (added.length) {
      setGalleryImages((current) => [...current, ...added]);
      setValue("galleryMediaIds", [...(getValues("galleryMediaIds") ?? []), ...added.map((asset) => asset.id)], { shouldDirty: true });
      setMessage(`${added.length} image${added.length === 1 ? "" : "s"} added to the gallery.`);
    }
    if (added.length !== uploads.length) setMessage("Some gallery images could not be uploaded.");
    setUploading(false);
  }

  function removeGalleryImage(mediaId: string) {
    setGalleryImages((current) => current.filter((image) => image.id !== mediaId));
    setValue("galleryMediaIds", (getValues("galleryMediaIds") ?? []).filter((id) => id !== mediaId), { shouldDirty: true });
  }

  async function submit(values: FormValues) {
    setMessage("");
    const payload = {
      ...values,
      startsAt: values.startsAt
        ? new Date(values.startsAt).toISOString()
        : null,
      endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : null,
      scheduledAt: values.scheduledAt
        ? new Date(values.scheduledAt).toISOString()
        : null,
    };
    const response = await fetch(
      activityId
        ? `/api/admin/activities/${activityId}`
        : "/api/admin/activities",
      {
        method: activityId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const result = await response.json();
    if (!response.ok) {
      setMessage(
        typeof result.error === "string"
          ? result.error
          : "Check the fields and try again.",
      );
      return;
    }
    setMessage("Activity saved.");
    if (!activityId) router.push(`/admin/activities/${result.id}`);
  }

  const chosenLocale = locales.find((item) => item.code === locale)!;
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <Link className="back-link" href="/admin/activities">
            <ArrowLeft size={15} /> Activities
          </Link>
          <p className="eyebrow">ACTIVITY EDITOR</p>
          <h1>{activityId ? "Edit activity" : "Create activity"}</h1>
          <p>Share a garden moment with the Leng Dei community.</p>
        </div>
        <Link className="preview-link" href="/activities" target="_blank">
          Preview activities ↗
        </Link>
      </div>
      <form className="editor-layout" onSubmit={handleSubmit(submit)}>
        <div className="editor-main">
          <section className="editor-panel">
            <div className="panel-heading">
              <div>
                <h2>Activity details</h2>
                <p>Start with the story and choose the language.</p>
              </div>
              <span className="required-note">* required</span>
            </div>
            <div
              className="locale-tabs"
              role="tablist"
              aria-label="Activity language"
            >
              {locales.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className={locale === item.code ? "active" : ""}
                  onClick={() => setLocale(item.code)}
                  role="tab"
                  aria-selected={locale === item.code}
                >
                  {item.label}
                  <span
                    className={
                      item.code === "en" ||
                      Boolean(translations[item.code]?.title)
                        ? "translation-dot ready"
                        : "translation-dot"
                    }
                  />
                </button>
              ))}
            </div>
            <div className="field-grid">
              <label className="full-field">
                Title ({chosenLocale.label})
                <input
                  {...register(`translations.${locale}.title`)}
                  placeholder="e.g. Saturday in the garden"
                />
                {errors.translations?.[locale]?.title && (
                  <span className="field-error">
                    Add a title for this language.
                  </span>
                )}
              </label>
              <label className="full-field">
                Short description
                <textarea
                  rows={2}
                  {...register(`translations.${locale}.summary`)}
                  placeholder="A sentence for activity listings"
                />
              </label>
              <label className="full-field">
                Full description
                <textarea
                  rows={7}
                  {...register(`translations.${locale}.description`)}
                  placeholder="What will visitors do, learn, or experience?"
                />
              </label>
              <label>
                URL slug
                <input
                  {...register("slug")}
                  placeholder="saturday-in-the-garden"
                />
                {errors.slug && (
                  <span className="field-error">
                    Use lowercase letters, numbers, and hyphens.
                  </span>
                )}
              </label>
              <label>
                Category
                <select {...register("categoryId")}>
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.slug.replaceAll("-", " ")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section className="editor-panel">
            <div className="panel-heading">
              <div>
                <h2>When & where</h2>
                <p>Set the timing and help guests find you.</p>
              </div>
            </div>
            <div className="field-grid">
              <label>
                Date & start time
                <input type="datetime-local" {...register("startsAt")} />
              </label>
              <label>
                End time
                <input type="datetime-local" {...register("endsAt")} />
              </label>
              <label>
                Location
                <input
                  {...register("location")}
                  placeholder="Leng Dei Garden, Phnom Penh"
                />
              </label>
              <label>
                Schedule publishing
                <input type="datetime-local" {...register("scheduledAt")} />
              </label>
              <label className="full-field">
                Registration link
                <input
                  type="url"
                  {...register("registrationUrl")}
                  placeholder="https://…"
                />
              </label>
              <label className="full-field">
                Registration information
                <textarea
                  rows={3}
                  {...register("registrationInfo")}
                  placeholder="Capacity, fee, what to bring…"
                />
              </label>
            </div>
          </section>
        </div>
        <aside className="editor-aside">
          <section className="editor-panel publish-panel">
            <p className="eyebrow">PUBLISHING</p>
            <label>
              Status
              <select {...register("status")}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <p className="publish-hint">
              Scheduled activities remain hidden until their publishing time.
            </p>
            <button
              className="button button-forest save-button"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                "Saving…"
              ) : (
                <>
                  <Save size={16} />
                  {status === "published" ? "Publish activity" : "Save draft"}
                </>
              )}
            </button>
            {message && (
              <p className="form-feedback" role="status">
                {message}
              </p>
            )}
          </section>
          <section className="editor-panel">
            <div className="panel-heading">
              <div>
                <h2>Cover photo</h2>
                <p>JPG, PNG, WebP or GIF · 8 MB max</p>
              </div>
            </div>
            <label className="upload-zone">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => upload(event.target.files?.[0])}
              />
              <span>
                <ImagePlus size={22} />
                {uploading ? "Uploading…" : "Choose an image"}
              </span>
            </label>
            {coverUrl && (
              <Image
                className="cover-preview"
                src={coverUrl}
                alt="Activity cover preview"
                width={1200}
                height={800}
              />
            )}
          </section>
          <section className="editor-panel">
            <div className="panel-heading">
              <div><h2>Gallery photos</h2><p>Add up to 24 activity images.</p></div>
            </div>
            <label className="upload-zone">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => { uploadGallery(event.target.files); event.currentTarget.value = ""; }} />
              <span><ImagePlus size={22} />{uploading ? "Uploading…" : "Choose gallery photos"}</span>
            </label>
            <div className="gallery-preview-grid">
              {galleryImages.map((image) => <div className="gallery-preview-item" key={image.id}><Image src={image.url} alt={image.filename} fill sizes="100px" /><button type="button" onClick={() => removeGalleryImage(image.id)} aria-label={`Remove ${image.filename}`}>Remove</button></div>)}
            </div>
          </section>
          <p className="missing-translation-note">
            A dot marks languages with saved content. Empty language fields are
            never overwritten when another language is edited.
          </p>
        </aside>
      </form>
    </>
  );
}
