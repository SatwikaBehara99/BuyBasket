import { NextResponse } from "next/server";
import { encode, getToken, type JWT } from "next-auth/jwt";
import type { NextRequest } from "next/server";

const ADMIN_INACTIVITY_MS = 10 * 60 * 1000; // 10 minutes
const ADMIN_ABSOLUTE_MS = 60 * 60 * 1000; // 1 hour

function isAdminWindowValid(token: JWT | null, now = Date.now()): boolean {
  if (!token || token.role !== "admin" || token.invalidated) {
    return false;
  }
  const loginTime = token.loginTime;
  const lastActivity = token.lastActivity;
  if (
    typeof loginTime !== "number" ||
    !Number.isFinite(loginTime) ||
    loginTime <= 0
  ) {
    return false;
  }
  if (
    typeof lastActivity !== "number" ||
    !Number.isFinite(lastActivity) ||
    lastActivity <= 0
  ) {
    return false;
  }
  if (loginTime > now + 60_000 || lastActivity > now + 60_000) {
    return false;
  }
  if (now - loginTime > ADMIN_ABSOLUTE_MS) {
    return false;
  }
  if (now - lastActivity > ADMIN_INACTIVITY_MS) {
    return false;
  }
  return true;
}

function clearSessionCookies(res: NextResponse) {
  res.cookies.delete("next-auth.session-token");
  res.cookies.delete("__Secure-next-auth.session-token");
}

async function refreshAdminSessionCookie(
  req: NextRequest,
  res: NextResponse,
  token: JWT
) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return;

  const isSecureCookie = req.cookies.has("__Secure-next-auth.session-token");
  const cookieName = isSecureCookie
    ? "__Secure-next-auth.session-token"
    : "next-auth.session-token";

  const remainingAbsoluteSec = Math.max(
    60,
    Math.floor(
      (ADMIN_ABSOLUTE_MS - (Date.now() - (token.loginTime as number))) / 1000
    )
  );

  const updatedToken: JWT = {
    ...token,
    lastActivity: Date.now(),
  };

  const encoded = await encode({
    token: updatedToken,
    secret,
    maxAge: remainingAbsoluteSec,
  });

  res.cookies.set(cookieName, encoded, {
    httpOnly: true,
    secure: isSecureCookie || req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: remainingAbsoluteSec,
  });
}

export async function middleware(req: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET;
  const token = await getToken({ req, secret });
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Protect Admin API routes at middleware layer in addition to server requireAdmin()
  if (pathname.startsWith("/api/admin")) {
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (token.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!isAdminWindowValid(token)) {
      const res = NextResponse.json(
        { error: "Admin session expired" },
        { status: 401 }
      );
      clearSessionCookies(res);
      return res;
    }

    const res = NextResponse.next();
    await refreshAdminSessionCookie(req, res, token);
    return res;
  }

  if (pathname === "/admin/login") {
    if (token && token.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (token && token.role === "admin") {
      if (
        isAdminWindowValid(token) &&
        req.nextUrl.searchParams.get("expired") !== "1"
      ) {
        return NextResponse.redirect(new URL("/admin", req.url));
      }
      const res = NextResponse.next();
      clearSessionCookies(res);
      return res;
    }
    return NextResponse.next();
  }

  if (pathname === "/login") {
    if (token && token.role === "admin") {
      if (isAdminWindowValid(token)) {
        return NextResponse.redirect(new URL("/admin", req.url));
      }
      const res = NextResponse.next();
      clearSessionCookies(res);
      return res;
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!token) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    if (token.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (!isAdminWindowValid(token)) {
      const res = NextResponse.redirect(
        new URL("/admin/login?expired=1", req.url)
      );
      clearSessionCookies(res);
      return res;
    }

    const res = NextResponse.next();
    await refreshAdminSessionCookie(req, res, token);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/admin/login", "/api/admin/:path*", "/login"],
};
