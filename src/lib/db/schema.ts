import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const roleName = pgEnum("role_name", ["super_admin", "editor"]);
export const publicationStatus = pgEnum("publication_status", ["draft", "published", "archived"]);
export const languageCode = pgEnum("language_code", ["en", "km", "fr"]);
export const inquiryStatus = pgEnum("inquiry_status", ["unread", "read", "in_progress", "resolved"]);

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: roleName("name").notNull().unique(),
  description: text("description"),
  ...timestamps,
});

export const permissions = pgTable("permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  resource: varchar("resource", { length: 64 }).notNull(),
  action: varchar("action", { length: 32 }).notNull(),
  createdAt: timestamps.createdAt,
}, (table) => [uniqueIndex("permissions_role_resource_action_uq").on(table.roleId, table.resource, table.action)]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  authUserId: text("auth_user_id").notNull().unique(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  displayName: varchar("display_name", { length: 180 }),
  roleId: uuid("role_id").notNull().references(() => roles.id),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const pages = pgTable("pages", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  status: publicationStatus("status").notNull().default("draft"),
  sortOrder: integer("sort_order").notNull().default(0),
  seoTitle: varchar("seo_title", { length: 180 }),
  seoDescription: text("seo_description"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
}, (table) => [index("pages_status_sort_idx").on(table.status, table.sortOrder)]);

export const pageSections = pgTable("page_sections", {
  id: uuid("id").defaultRandom().primaryKey(),
  pageId: uuid("page_id").notNull().references(() => pages.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 48 }).notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  sortOrder: integer("sort_order").notNull().default(0),
  enabled: boolean("enabled").notNull().default(true),
  ...timestamps,
}, (table) => [index("page_sections_page_order_idx").on(table.pageId, table.sortOrder)]);

export const contentTranslations = pgTable("content_translations", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityType: varchar("entity_type", { length: 48 }).notNull(),
  entityId: uuid("entity_id").notNull(),
  field: varchar("field", { length: 128 }).notNull(),
  locale: languageCode("locale").notNull(),
  value: text("value").notNull(),
  ...timestamps,
}, (table) => [
  uniqueIndex("content_translations_entity_field_locale_uq").on(table.entityType, table.entityId, table.field, table.locale),
  index("content_translations_entity_idx").on(table.entityType, table.entityId),
]);

export const activityCategories = pgTable("activity_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  ...timestamps,
});

export const activities = pgTable("activities", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  categoryId: uuid("category_id").references(() => activityCategories.id, { onDelete: "set null" }),
  status: publicationStatus("status").notNull().default("draft"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  location: text("location"),
  registrationUrl: text("registration_url"),
  registrationInfo: text("registration_info"),
  coverMediaId: uuid("cover_media_id"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
}, (table) => [
  index("activities_status_date_idx").on(table.status, table.startsAt),
  index("activities_category_idx").on(table.categoryId),
]);

export const programs = pgTable("programs", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  status: publicationStatus("status").notNull().default("published"),
  sortOrder: integer("sort_order").notNull().default(0),
  coverMediaId: uuid("cover_media_id"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
}, (table) => [index("programs_status_sort_idx").on(table.status, table.sortOrder)]);

export const teamMembers = pgTable("team_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  imageMediaId: uuid("image_media_id"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...timestamps,
}, (table) => [index("team_members_active_sort_idx").on(table.active, table.sortOrder)]);

export const galleryAlbums = pgTable("gallery_albums", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  bucketKey: text("bucket_key").notNull().unique(),
  filename: varchar("filename", { length: 255 }).notNull(),
  contentType: varchar("content_type", { length: 120 }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
}, (table) => [index("media_assets_type_idx").on(table.contentType)]);

export const activityImages = pgTable("activity_images", {
  activityId: uuid("activity_id").notNull().references(() => activities.id, { onDelete: "cascade" }),
  mediaId: uuid("media_id").notNull().references(() => mediaAssets.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
}, (table) => [uniqueIndex("activity_images_activity_media_uq").on(table.activityId, table.mediaId)]);

export const albumMedia = pgTable("album_media", {
  albumId: uuid("album_id").notNull().references(() => galleryAlbums.id, { onDelete: "cascade" }),
  mediaId: uuid("media_id").notNull().references(() => mediaAssets.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
}, (table) => [uniqueIndex("album_media_album_media_uq").on(table.albumId, table.mediaId)]);

export const impactStatistics = pgTable("impact_statistics", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: varchar("value", { length: 80 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const navigationItems = pgTable("navigation_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  parentId: uuid("parent_id").references((): AnyPgColumn => navigationItems.id, { onDelete: "cascade" }),
  href: text("href").notNull(),
  external: boolean("external").notNull().default(false),
  placement: varchar("placement", { length: 16 }).notNull().default("header"),
  sortOrder: integer("sort_order").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  ...timestamps,
}, (table) => [
  index("navigation_items_placement_order_idx").on(table.placement, table.sortOrder),
  uniqueIndex("navigation_items_placement_href_uq").on(table.placement, table.href),
]);

export const inquiries = pgTable("inquiries", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  interest: varchar("interest", { length: 120 }),
  message: text("message").notNull(),
  status: inquiryStatus("status").notNull().default("unread"),
  ...timestamps,
}, (table) => [index("inquiries_status_created_idx").on(table.status, table.createdAt)]);

export const websiteSettings = pgTable("website_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: varchar("key", { length: 120 }).notNull().unique(),
  value: jsonb("value").$type<unknown>().notNull(),
  ...timestamps,
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 64 }).notNull(),
  entityType: varchar("entity_type", { length: 48 }).notNull(),
  entityId: uuid("entity_id"),
  details: jsonb("details").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("audit_logs_entity_created_idx").on(table.entityType, table.createdAt)]);