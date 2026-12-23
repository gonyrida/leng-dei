import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { activityCategories } from "@/lib/db/schema";
import { getCmsUser } from "@/lib/auth/authorization";

export async function GET() {
  const user = await getCmsUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await db.select().from(activityCategories).orderBy(asc(activityCategories.slug)));
}