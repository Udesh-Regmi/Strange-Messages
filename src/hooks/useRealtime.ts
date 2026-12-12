"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

export type RealtimeStatus = "connecting" | "connected" | "disconnected";

/**
 * One realtime client for chat and nearby rooms.
 * - Connects to NEXT_PUBLIC_REALTIME_URL (no-op/disconnected when unset).
 * - Auto-reconnects with backoff (socket.io built-in).
 * - Verifies the NextAuth cookie server-side; unknown users are rejected.
 * - Cleans up listeners and the socket on unmount / channel change.
 * Callers must keep HTTP polling working when status !== "connected".
 */
export function useRealtime(channel: string | null) {
  const [status, setStatus] = useState<RealtimeStatus>("disconnected");
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_REALTIME_URL;
    if (!channel || !url) {
      setStatus("disconnected");
      return;
    }

    setStatus("connecting");
    const socket = io(url, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 8000,
    });
    socketRef.current = socket;

    const onConnect = () => {
      setStatus("connected");
      socket.emit("channel:join", { channel });
    };
    const onDisconnect = () => setStatus("disconnected");
    const onConnectError = () => setStatus("disconnected");

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    return () => {
      socket.emit("channel:leave", { channel });
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.disconnect();
      socketRef.current = null;
      setStatus("disconnected");
    };
  }, [channel]);

  return {
    status,
    socketRef,
    emit: (event: string, payload?: unknown) => {
      socketRef.current?.emit(event, payload);
    },
    on: <T>(event: string, handler: (data: T) => void) => {
      socketRef.current?.on(event, handler);
      return () => socketRef.current?.off(event, handler);
    },
  };
}
