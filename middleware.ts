import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function unauthorized() {
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Admin Dashboard"' },
  });
}

export function middleware(req: NextRequest) {
  const username = process.env.ADMIN_USER;
  const password = process.env.ADMIN_PASS;

  // If not configured, don't block access (useful for local dev).
  if (!username || !password) return NextResponse.next();

  const auth = req.headers.get("authorization");
  if (!auth) return unauthorized();

  const [scheme, encoded] = auth.split(" ");
  if (scheme !== "Basic" || !encoded) return unauthorized();

  let decoded = "";
  try {
    decoded = atob(encoded);
  } catch {
    return unauthorized();
  }

  const sep = decoded.indexOf(":");
  if (sep < 0) return unauthorized();

  const user = decoded.slice(0, sep);
  const pass = decoded.slice(sep + 1);
  if (user !== username || pass !== password) return unauthorized();

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard-admin/:path*", "/api/admin/:path*"],
};

