import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { activities, albumMedia, mediaAssets, programs, teamMembers } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";
import { getStorageClient, uploadsBucket } from "@/lib/storage/s3";

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/media/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) return Response.json({ error: "Image not found." }, { status: 404 });
  const [activityUse, programUse, teamUse, galleryUse] = await Promise.all([
    db.select({ id: activities.id }).from(activities).where(eq(activities.coverMediaId, id)).limit(1),
    db.select({ id: programs.id }).from(programs).where(eq(programs.coverMediaId, id)).limit(1),
    db.select({ id: teamMembers.id }).from(teamMembers).where(eq(teamMembers.imageMediaId, id)).limit(1),
    db.select({ mediaId: albumMedia.mediaId }).from(albumMedia).where(eq(albumMedia.mediaId, id)).limit(1),
  ]);
  if (activityUse.length || programUse.length || teamUse.length || galleryUse.length) return Response.json({ error: "This image is still used by website content." }, { status: 409 });
  await getStorageClient().send(new DeleteObjectCommand({ Bucket: uploadsBucket, Key: asset.bucketKey }));
  await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  return Response.json({ ok: true });
}