import { consume, LimitExceeded, limitRequest } from "@/lib/limits";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const POST = async (request: Request) => {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const question = body?.question;
  if (typeof question !== "string" || !question.trim() || question.length > 12000) {
    return NextResponse.json({ error: "Invalid question" }, { status: 400 });
  }

  try {
    await limitRequest("ai", userId, 5, 25, 86400000);
    // Reserve a call before contacting the provider, including during concurrent requests.
    const month = new Date().toISOString().slice(0, 7);
    await consume(`ai:monthly:${month}`, 1000, 36500 * 86400000);
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        max_tokens: 512,
        messages: [
          {
            role: "system",
            content:
              "You are a knowledgeable assistant that provides quality information.",
          },
          {
            role: "user",
            content: `Tell me ${question}`,
          },
        ],
      }),
    });

    if (!response.ok) throw new Error("AI provider unavailable");
    const responseData = await response.json();
    const reply = responseData.choices[0].message.content;

    return NextResponse.json({ reply });
  } catch (error) {
    if (error instanceof LimitExceeded) return NextResponse.json({ error: error.message }, { status: 429 });
    return NextResponse.json({
      error: "An error occurred while processing your request.",
    }, { status: 502 });
  }
};
