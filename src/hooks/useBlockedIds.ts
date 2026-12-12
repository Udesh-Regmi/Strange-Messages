"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";

type BlockedResponse = {
  success: boolean;
  blocked: { blockedId: string; createdAt: string }[];
  hiddenUserIds: string[];
};

/** Ids this user must not see (both block directions), plus the directional blocked list. */
export function useBlockedIds() {
  const { status } = useSession();
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (status !== "authenticated") {
      setHiddenIds([]);
      setBlockedIds([]);
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch("/api/safety/block");
      const data = (await response.json().catch(() => null)) as BlockedResponse | null;
      if (response.ok && data?.success) {
        setHiddenIds(data.hiddenUserIds ?? []);
        setBlockedIds((data.blocked ?? []).map((b) => b.blockedId));
      }
    } catch {
      // Keep last known state; surfaces degrade gracefully without blocks.
    } finally {
      setIsLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { hiddenIds, blockedIds, isLoading, refresh };
}
