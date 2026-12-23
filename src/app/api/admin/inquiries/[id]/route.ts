import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { inquiries } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function DELETE(_request: Request, context: RouteContext<"/api/admin/inquiries/[id]">) {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  const [row] = await db.delete(inquiries).where(eq(inquiries.id, id)).returning({ id: inquiries.id });
  return row ? Response.json({ ok: true }) : Response.json({ error: "Inquiry not found." }, { status: 404 });
}