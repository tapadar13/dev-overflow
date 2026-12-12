import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublic = createRouteMatcher([
  "/", "/sign-in(.*)", "/sign-up(.*)", "/api/webhook", "/question/:id",
  "/tags", "/tags/:id", "/community", "/jobs",
]);

export default clerkMiddleware(async (auth, request) => {
  if (request.nextUrl.pathname === "/api/chatgpt") {
    if (!(await auth()).userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    return;
  }
  if (!isPublic(request)) await auth.protect();
});

export const config = { matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"] };
