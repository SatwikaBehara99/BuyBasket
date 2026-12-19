"use client";

import { useEffect, useRef } from "react";
import { signOut } from "next-auth/react";

const INACTIVE_TIME = 10 * 60 * 1000; // 10 minutes
const SESSION_TIME = 60 * 60 * 1000; // 1 hour
const PING_INTERVAL = 60 * 1000; // throttle session activity pings to 1/min

export default function AdminAutoLogout() {
  const lastPingRef = useRef(0);

  useEffect(() => {
    let inactivityTimer: ReturnType<typeof setTimeout>;

    const sessionTimeout = setTimeout(() => {
      signOut({ callbackUrl: "/admin/login?expired=1" });
    }, SESSION_TIME);

    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        signOut({ callbackUrl: "/admin/login?expired=1" });
      }, INACTIVE_TIME);

      const now = Date.now();
      if (now - lastPingRef.current > PING_INTERVAL) {
        lastPingRef.current = now;
        fetch("/api/auth/session").catch(() => {});
      }
    };

    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("keydown", resetTimer);
    window.addEventListener("click", resetTimer);

    resetTimer();

    return () => {
      clearTimeout(inactivityTimer);
      clearTimeout(sessionTimeout);
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      window.removeEventListener("click", resetTimer);
    };
  }, []);

  return null;
}
