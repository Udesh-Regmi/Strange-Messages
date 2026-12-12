"use client";

import { useCallback } from "react";

import type { MuteTargetType } from "@/modules/safety/mute.model";
import type { ReportTargetType } from "@/config/safety";
import { useToast } from "@/hooks/use-toast";

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.success === false) {
    throw new Error(data?.message ?? "Request failed");
  }
  return data;
}

/** Shared client actions for block / mute / report. Surfaces import this hook — no duplicated fetch logic. */
export function useSafetyActions() {
  const { toast } = useToast();

  const run = useCallback(
    async (task: () => Promise<unknown>, successTitle?: string) => {
      try {
        await task();
        if (successTitle) toast({ title: successTitle });
        return true;
      } catch (error) {
        toast({
          title: "Could not complete that action",
          description: error instanceof Error ? error.message : undefined,
          variant: "destructive",
        });
        return false;
      }
    },
    [toast]
  );

  const blockUser = useCallback(
    (blockedId: string) =>
      run(() => postJson("/api/safety/block", { blockedId, action: "block" }), "Blocked"),
    [run]
  );

  const unblockUser = useCallback(
    (blockedId: string) =>
      run(() => postJson("/api/safety/block", { blockedId, action: "unblock" }), "Unblocked"),
    [run]
  );

  const muteTarget = useCallback(
    (targetType: MuteTargetType, targetId: string, expiresAt?: string) =>
      run(
        () => postJson("/api/safety/mute", { targetType, targetId, action: "mute", expiresAt }),
        "Muted"
      ),
    [run]
  );

  const unmuteTarget = useCallback(
    (targetType: MuteTargetType, targetId: string) =>
      run(() => postJson("/api/safety/mute", { targetType, targetId, action: "unmute" }), "Unmuted"),
    [run]
  );

  const report = useCallback(
    (targetType: ReportTargetType, targetId: string, reason: string, note?: string) =>
      run(() => postJson("/api/reports", { targetType, targetId, reason, note })),
    [run]
  );

  return { blockUser, unblockUser, muteTarget, unmuteTarget, report };
}
