import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { inquiries } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await db.select().from(inquiries).orderBy(asc(inquiries.createdAt)));
}

export async function PATCH(request: Request) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { id?: string; status?: string } | null;
  if (!body?.id || !["unread", "read", "in_progress", "resolved"].includes(body.status ?? "")) return Response.json({ error: "Invalid inquiry update." }, { status: 400 });
  await db.update(inquiries).set({ status: body.status as "unread" | "read" | "in_progress" | "resolved", updatedAt: new Date() }).where(eq(inquiries.id, body.id));
  return Response.json({ ok: true });
}