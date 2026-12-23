import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { albumMedia } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function POST(request: Request, context: RouteContext<"/api/admin/gallery/[id]/media">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null) as { mediaId?: string; featured?: boolean } | null;
  if (!body?.mediaId) return Response.json({ error: "Choose an image." }, { status: 400 });
  await db.insert(albumMedia).values({ albumId: id, mediaId: body.mediaId, featured: body.featured ?? false }).onConflictDoNothing();
  return Response.json({ ok: true });
}

export async function DELETE(request: Request, context: RouteContext<"/api/admin/gallery/[id]/media">) {
  if (!await getCmsUser()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const mediaId = searchParams.get("mediaId");
  if (!mediaId) return Response.json({ error: "Choose an image." }, { status: 400 });
  await db.delete(albumMedia).where(and(eq(albumMedia.albumId, id), eq(albumMedia.mediaId, mediaId)));
  return Response.json({ ok: true });
}