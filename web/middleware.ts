import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/analyze(.*)",
  "/api/usage(.*)",
  "/api/history(.*)",
  "/api/stripe/checkout(.*)",
  "/api/stripe/portal(.*)",
]);

// Clerk keys are inlined (publishable) / read (secret) at the edge. If either
// is missing — e.g. a preview deploy without env vars — calling clerkMiddleware
// itself throws MIDDLEWARE_INVOCATION_FAILED. So we only wire up Clerk when both
// keys are present; otherwise we degrade gracefully instead of 500ing.
const clerkConfigured =
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  !!process.env.CLERK_SECRET_KEY;

const clerkHandler = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    try {
      await auth.protect();
    } catch {
      return NextResponse.redirect(new URL("/sign-in", req.url));
    }
  }
});

export default function middleware(req: NextRequest, ev: unknown) {
  if (!clerkConfigured) {
    // No auth available: send protected routes to sign-in, let public pages through.
    if (isProtectedRoute(req)) {
      return NextResponse.redirect(new URL("/sign-in", req.url));
    }
    return NextResponse.next();
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (clerkHandler as any)(req, ev);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
