import { randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { asc, ilike, or } from "drizzle-orm";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { db } from "@/lib/db";
import { mediaAssets } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";

const supportedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const maximumBytes = 8 * 1024 * 1024;

export async function GET(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim();
  const rows = await db.select().from(mediaAssets)
    .where(query ? or(ilike(mediaAssets.filename, `%${query}%`), ilike(mediaAssets.contentType, `%${query}%`)) : undefined)
    .orderBy(asc(mediaAssets.createdAt)).limit(100);
  const storage = rows.length ? getStorageClient() : null;
  return Response.json(await Promise.all(rows.map(async (asset) => ({
    ...asset,
    url: storage ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: uploadsBucket, Key: asset.bucketKey }), { expiresIn: 3600 }) : null,
  }))));
}

export async function POST(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose an image to upload." }, { status: 400 });
  if (!supportedTypes.has(file.type)) return Response.json({ error: "Use a JPEG, PNG, WebP, or GIF image." }, { status: 415 });
  if (file.size < 1 || file.size > maximumBytes) return Response.json({ error: "Images must be smaller than 8 MB." }, { status: 413 });
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "img";
  const key = `media/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
  const storage = getStorageClient();
  await storage.send(new PutObjectCommand({ Bucket: uploadsBucket, Key: key, Body: Buffer.from(await file.arrayBuffer()), ContentType: file.type }));
  const [asset] = await db.insert(mediaAssets).values({ bucketKey: key, filename: file.name.slice(0, 255), contentType: file.type, sizeBytes: file.size, uploadedBy: user.id }).returning();
  const url = await getSignedUrl(storage, new (await import("@aws-sdk/client-s3")).GetObjectCommand({ Bucket: uploadsBucket, Key: key }), { expiresIn: 3600 });
  return Response.json({ ...asset, url }, { status: 201 });
}