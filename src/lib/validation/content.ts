import { z } from "zod";

export const localeSchema = z.enum(["en", "km", "fr"]);

export const activityInputSchema = z.object({
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: z.enum(["draft", "published", "archived"]),
  categoryId: z.string().uuid().optional().nullable(),
  startsAt: z.string().refine((value) => !value || !Number.isNaN(Date.parse(value))).optional().nullable(),
  endsAt: z.string().refine((value) => !value || !Number.isNaN(Date.parse(value))).optional().nullable(),
  scheduledAt: z.string().refine((value) => !value || !Number.isNaN(Date.parse(value))).optional().nullable(),
  location: z.string().trim().max(500).optional().nullable(),
  registrationUrl: z.string().url().max(2000).optional().or(z.literal("")),
  registrationInfo: z.string().trim().max(4000).optional().nullable(),
  coverMediaId: z.string().uuid().optional().nullable(),
  galleryMediaIds: z.array(z.string().uuid()).max(24).optional(),
  translations: z.object({
    en: z.object({ title: z.string().trim().min(2).max(180), summary: z.string().trim().max(500), description: z.string().trim().max(12000) }),
    km: z.object({ title: z.string().trim().max(180), summary: z.string().trim().max(500), description: z.string().trim().max(12000) }).optional(),
    fr: z.object({ title: z.string().trim().max(180), summary: z.string().trim().max(500), description: z.string().trim().max(12000) }).optional(),
  }),
});

export const inquiryInputSchema = z.object({
  name: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(320),
  interest: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(0).optional(),
});

export const pageInputSchema = z.object({
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: z.enum(["draft", "published"]),
  seoTitle: z.string().trim().max(180).optional(),
  seoDescription: z.string().trim().max(500).optional(),
  sections: z.array(z.object({
    type: z.enum(["hero", "text", "image", "image_text", "gallery", "statistics", "team", "activities", "programs", "call_to_action"]),
    sortOrder: z.number().int().min(0),
    enabled: z.boolean(),
    data: z.record(z.string(), z.unknown()),
    translations: z.record(localeSchema, z.record(z.string(), z.string().max(12000))).optional(),
  })).max(40),
});