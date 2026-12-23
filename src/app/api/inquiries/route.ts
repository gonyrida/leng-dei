import { db } from "@/lib/db";
import { inquiries } from "@/lib/db/schema";
import { inquiryInputSchema } from "@/lib/validation/content";
import { withinRateLimit } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && new URL(origin).host !== host) return Response.json({ error: "Invalid origin." }, { status: 403 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!withinRateLimit(`inquiry:${ip}`, 4, 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });

  const parsed = inquiryInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check the form fields and try again." }, { status: 400 });
  if (parsed.data.website) return Response.json({ ok: true });

  const [inquiry] = await db.insert(inquiries).values({
    name: parsed.data.name,
    email: parsed.data.email,
    interest: parsed.data.interest || null,
    message: parsed.data.message,
  }).returning({ id: inquiries.id });
  return Response.json({ ok: true, id: inquiry.id }, { status: 201 });
}