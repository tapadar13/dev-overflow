import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { id } from "@/lib/action-schemas";
import { recordQuestionView } from "@/lib/data/views";
import { LimitExceeded, limitRequest } from "@/lib/limits";

const guestView = z.object({ questionId: id, session: z.string().uuid() });

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 });
  }
  if ((await auth()).userId) return new Response(null, { status: 204 });
  const data = guestView.safeParse(await request.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  try {
    await limitRequest("guestQuestionView", data.data.session, 30, 150);
    const counted = await recordQuestionView(data.data.questionId, `guest:${data.data.session}`);
    return Response.json({ counted });
  } catch (error) {
    if (error instanceof LimitExceeded) return new Response(null, { status: 429 });
    throw error;
  }
}
