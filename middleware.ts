import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublic = createRouteMatcher([
  "/", "/sign-in(.*)", "/sign-up(.*)", "/api/images/:id", "/api/webhook", "/api/question-view", "/question/:id",
  "/tags", "/tags/:id", "/community", "/jobs",
]);

export default clerkMiddleware(async (auth, request) => {
  if (request.nextUrl.pathname === "/api/chatgpt") {
    if (!(await auth()).userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    return;
  }
  if (!isPublic(request)) await auth.protect();
}, {
  contentSecurityPolicy: {
    strict: true,
    reportOnly: process.env.VERCEL_ENV === "preview",
    directives: {
      "frame-ancestors": ["'none'"],
      "object-src": ["'none'"],
      "base-uri": ["'self'"],
      "connect-src": ["https://*.tiny.cloud", "https://*.tinymce.com"],
      "style-src": ["https://*.tiny.cloud"],
      "font-src": ["'self'", "data:", "https://*.tiny.cloud"],
    },
  },
});

export const config = { matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"] };
