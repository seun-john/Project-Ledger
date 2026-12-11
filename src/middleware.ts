import { NextResponse, type NextRequest } from "next/server";
import { checkRequest } from "@/lib/request-guard";

/** Refuses cross-site writes and requests for a non-local host name. */
export function middleware(request: NextRequest) {
  const reason = checkRequest({
    method: request.method,
    host: request.headers.get("host"),
    origin: request.headers.get("origin"),
    contentType: request.headers.get("content-type"),
  });
  if (reason) return NextResponse.json({ error: reason }, { status: 403 });
  return NextResponse.next();
}

export const config = {
  // Every page and API route; static build assets hold no client data.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
