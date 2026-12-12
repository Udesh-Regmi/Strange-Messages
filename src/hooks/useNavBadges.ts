"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export type NavBadges = {
  pendingRequests: number;
  unreadChats: number;
  unreadNotifications: number;
};

/** All navbar badge counts from one hook (Phase E). Polls politely. */
export function useNavBadges(): NavBadges {
  const { status } = useSession();
  const [badges, setBadges] = useState<NavBadges>({
    pendingRequests: 0,
    unreadChats: 0,
    unreadNotifications: 0,
  });

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    const load = async () => {
      try {
        const [connRes, notifRes] = await Promise.all([
          fetch("/api/connections/unread-count"),
          fetch("/api/notifications"),
        ]);
        const conn = await connRes.json().catch(() => null);
        const notif = await notifRes.json().catch(() => null);
        if (cancelled) return;
        setBadges({
          pendingRequests: conn?.pendingRequests ?? 0,
          unreadChats: conn?.unreadMessages ?? conn?.unreadChats ?? 0,
          unreadNotifications: notif?.unread ?? 0,
        });
      } catch {
        // badges keep last known values
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [status]);

  return badges;
}
