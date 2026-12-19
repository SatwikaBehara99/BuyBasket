import { NextAuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { decode } from "next-auth/jwt";
import { cookies } from "next/headers";
import { createHash } from "crypto";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getClientIpFromHeaders,
  isRateLimited,
  resetRateLimit,
} from "@/lib/rate-limit";

const LOGIN_EMAIL_LIMIT = 8;
const LOGIN_IP_LIMIT = 25;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export const ADMIN_INACTIVITY_MS = 10 * 60 * 1000; // 10 minutes
export const ADMIN_ABSOLUTE_MS = 60 * 60 * 1000; // 1 hour

export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
  phone?: string | null;
  role: "admin" | "user";
  pwdEpoch?: string;
}

export function computePasswordEpoch(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

export function isAdminTokenWindowValid(
  loginTime: unknown,
  lastActivity: unknown,
  now = Date.now()
): boolean {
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

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "user-login",
      name: "User Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        const ip = getClientIpFromHeaders(req?.headers);
        const emailKey = `login:email:${email}`;
        const ipKey = `login:ip:${ip}`;

        if (
          !isRateLimited(emailKey, LOGIN_EMAIL_LIMIT, LOGIN_WINDOW_MS).allowed ||
          !isRateLimited(ipKey, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS).allowed
        ) {
          throw new Error("TOO_MANY_LOGIN_ATTEMPTS");
        }

        const recordFailure = () => {
          checkRateLimit(emailKey, LOGIN_EMAIL_LIMIT, LOGIN_WINDOW_MS);
          checkRateLimit(ipKey, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS);
        };

        const admin = await prisma.admin.findUnique({ where: { email } });
        if (admin) {
          const valid = await bcrypt.compare(password, admin.password);
          if (!valid) {
            recordFailure();
            return null;
          }
          resetRateLimit(emailKey);
          return {
            id: admin.id,
            email: admin.email,
            name: "Admin",
            role: "admin",
          };
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          recordFailure();
          return null;
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
          recordFailure();
          return null;
        }

        resetRateLimit(emailKey);
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: "user",
          pwdEpoch: computePasswordEpoch(user.password),
        };
      },
    }),

    CredentialsProvider({
      id: "admin-login",
      name: "Admin Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        const ip = getClientIpFromHeaders(req?.headers);
        const emailKey = `login:email:${email}`;
        const ipKey = `login:ip:${ip}`;

        if (
          !isRateLimited(emailKey, LOGIN_EMAIL_LIMIT, LOGIN_WINDOW_MS).allowed ||
          !isRateLimited(ipKey, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS).allowed
        ) {
          throw new Error("TOO_MANY_LOGIN_ATTEMPTS");
        }

        const recordFailure = () => {
          checkRateLimit(emailKey, LOGIN_EMAIL_LIMIT, LOGIN_WINDOW_MS);
          checkRateLimit(ipKey, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS);
        };

        const admin = await prisma.admin.findUnique({ where: { email } });
        if (!admin || admin.role !== "admin") {
          recordFailure();
          return null;
        }

        const valid = await bcrypt.compare(password, admin.password);
        if (!valid) {
          recordFailure();
          return null;
        }

        resetRateLimit(emailKey);
        return {
          id: admin.id,
          email: admin.email,
          name: "Admin",
          role: "admin",
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  jwt: {
    maxAge: 30 * 24 * 60 * 60,
  },

  callbacks: {
    async jwt({ token, user }) {
      const now = Date.now();

      if (user) {
        const authUser = user as unknown as SessionUser;
        token.id = authUser.id;
        token.role = authUser.role;
        token.name = authUser.name ?? token.name;
        token.phone = authUser.phone ?? token.phone;
        token.pwdEpoch = authUser.pwdEpoch;
        token.loginTime = now;
        token.lastActivity = now;
        token.invalidated = false;
        return token;
      }

      if (token.invalidated || !token.id) {
        token.invalidated = true;
        return token;
      }

      if (token.role === "admin") {
        if (!isAdminTokenWindowValid(token.loginTime, token.lastActivity, now)) {
          token.invalidated = true;
          return token;
        }

        const dbAdmin = await prisma.admin.findUnique({
          where: { id: String(token.id) },
          select: { id: true, role: true, email: true },
        });
        if (!dbAdmin || dbAdmin.role !== "admin") {
          token.invalidated = true;
          return token;
        }

        token.email = dbAdmin.email;
        token.lastActivity = now;
        return token;
      }

      if (token.role === "user") {
        const dbUser = await prisma.user.findUnique({
          where: { id: String(token.id) },
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
            password: true,
          },
        });
        if (!dbUser) {
          token.invalidated = true;
          return token;
        }

        const currentEpoch = computePasswordEpoch(dbUser.password);
        if (!token.pwdEpoch || token.pwdEpoch !== currentEpoch) {
          token.invalidated = true;
          return token;
        }

        token.email = dbUser.email;
        token.name = dbUser.name;
        token.phone = dbUser.phone;
        token.lastActivity = now;
      }

      return token;
    },

    async session({ session, token }) {
      if (token.invalidated || !token.id) {
        return { expires: session.expires };
      }

      if (
        token.role === "admin" &&
        !isAdminTokenWindowValid(token.loginTime, token.lastActivity)
      ) {
        return { expires: session.expires };
      }

      if (session.user) {
        const sUser = session.user as unknown as SessionUser;
        sUser.id = String(token.id);
        sUser.role = token.role === "admin" ? "admin" : "user";
        sUser.name = (token.name as string) || null;
        sUser.email = (token.email as string) || "";
        sUser.phone = (token.phone as string) || null;
      }
      return session;
    },
  },

  pages: {
    signIn: "/login",
  },

  secret: process.env.NEXTAUTH_SECRET,
};

export async function getAuthSession() {
  return getServerSession(authOptions);
}

async function readDecodedSessionCookie() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return null;

  const cookieStore = await cookies();
  const rawToken =
    cookieStore.get("__Secure-next-auth.session-token")?.value ||
    cookieStore.get("next-auth.session-token")?.value;

  if (!rawToken) return null;

  try {
    return await decode({ token: rawToken, secret });
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser | null> {
  const session = await getAuthSession();
  const user = session?.user as unknown as SessionUser | undefined;
  if (!user?.id || !user?.email) return null;

  if (user.role === "admin") {
    return requireAdmin();
  }

  const decoded = await readDecodedSessionCookie();
  if (!decoded || decoded.invalidated || decoded.id !== user.id) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, name: true, phone: true, password: true },
  });
  if (!dbUser) return null;

  const currentEpoch = computePasswordEpoch(dbUser.password);
  if (!decoded.pwdEpoch || decoded.pwdEpoch !== currentEpoch) {
    return null;
  }

  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    phone: dbUser.phone,
    role: "user",
  };
}

export async function requireAdmin(): Promise<SessionUser | null> {
  const session = await getAuthSession();
  const user = session?.user as unknown as SessionUser | undefined;
  if (!user?.id || !user?.email || user.role !== "admin") return null;

  const decoded = await readDecodedSessionCookie();
  if (!decoded || decoded.invalidated || decoded.role !== "admin") {
    return null;
  }

  if (!isAdminTokenWindowValid(decoded.loginTime, decoded.lastActivity)) {
    return null;
  }

  const dbAdmin = await prisma.admin.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, role: true },
  });

  if (!dbAdmin || dbAdmin.role !== "admin") {
    return null;
  }

  return {
    id: dbAdmin.id,
    email: dbAdmin.email,
    name: "Admin",
    role: "admin",
  };
}
