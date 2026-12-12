/**
 * Standalone Socket.IO realtime service.
 *
 * Runs independently from the Next.js web tier so it can be scaled
 * horizontally. All instances share rooms/presence through the Redis adapter,
 * which is what makes multi-instance (load balanced) chat work.
 *
 * Run: `npm run realtime`
 */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";

const require = createRequire(import.meta.url);
const { decode } = require("next-auth/jwt");

const PORT = Number(process.env.REALTIME_PORT ?? 4001);
const REDIS_URL = process.env.REDIS_URL;
const SECRET =
  process.env.NEXTAUTH_SECRET ?? process.env.NEXT_AUTH_SECRET;
const ALLOWED_ORIGINS = (
  process.env.CORS_ORIGIN ?? "http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const MAX_MESSAGE_LENGTH = 2000;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL;
const INTERNAL_SECRET =
  process.env.REALTIME_INTERNAL_SECRET ?? SECRET;

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 65536) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        resolve({});
      }
    });
  });
}

async function authorizeChannel(socket, channel) {
  // Without a web app to ask, only join user/presence rooms (no message data).
  if (!APP_URL) return channel.startsWith("user:");
  try {
    const res = await fetch(
      `${APP_URL.replace(/\/$/, "")}/api/realtime/authorize?channel=${encodeURIComponent(channel)}`,
      { headers: { cookie: socket.handshake.headers.cookie ?? "" } }
    );
    const data = await res.json().catch(() => null);
    return Boolean(data?.allowed);
  } catch {
    return false;
  }
}

async function broadcastPresence(io, channel) {
  try {
    const sockets = await io.in(channel).fetchSockets();
    io.to(channel).emit("presence", { channel, count: sockets.length });
  } catch {
    // presence is best-effort
  }
}

function parseCookies(header = "") {
  return header.split(";").reduce((acc, pair) => {
    const index = pair.indexOf("=");
    if (index === -1) return acc;
    const key = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (key) acc[key] = decodeURIComponent(value);
    return acc;
  }, {});
}

async function authenticate(socket) {
  const cookies = parseCookies(socket.handshake.headers.cookie);
  const rawToken =
    cookies["__Secure-next-auth.session-token"] ??
    cookies["next-auth.session-token"];

  if (!rawToken || !SECRET) return null;

  try {
    const token = await decode({ token: rawToken, secret: SECRET });
    if (!token?._id) return null;
    return {
      id: String(token._id),
      username: token.username ?? token.email,
      email: token.email,
    };
  } catch (error) {
    console.error("[realtime] token decode failed:", error.message);
    return null;
  }
}

const METRICS_TOKEN = process.env.METRICS_TOKEN;
const realtimeCounters = { messages: 0, disconnects: 0 };

const httpServer = createServer(async (req, res) => {
  if (req.url === "/metrics") {
    if (!METRICS_TOKEN || req.headers.authorization !== `Bearer ${METRICS_TOKEN}`) {
      res.writeHead(401);
      res.end();
      return;
    }
    const adapter = ioRef?.sockets?.adapter;
    const rooms = adapter?.rooms ? adapter.rooms.size : 0;
    const connections = ioRef?.engine?.clientsCount ?? 0;
    const body = [
      "# HELP realtime_connections Active socket connections",
      "# TYPE realtime_connections gauge",
      `realtime_connections ${connections}`,
      "# HELP realtime_rooms Active rooms",
      "# TYPE realtime_rooms gauge",
      `realtime_rooms ${rooms}`,
      "# HELP realtime_messages_total Chat messages relayed",
      "# TYPE realtime_messages_total counter",
      `realtime_messages_total ${realtimeCounters.messages}`,
      "# HELP realtime_disconnects_total Socket disconnects",
      "# TYPE realtime_disconnects_total counter",
      `realtime_disconnects_total ${realtimeCounters.disconnects}`,
      "",
    ].join("\n");
    res.writeHead(200, { "content-type": "text/plain; version=0.0.4; charset=utf-8" });
    res.end(body);
    return;
  }

  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  if (req.method === "POST" && req.url === "/internal/emit") {
    if (!INTERNAL_SECRET || req.headers["x-realtime-secret"] !== INTERNAL_SECRET) {
      res.writeHead(401);
      res.end();
      return;
    }
    const body = await readBody(req);
    const { room, event, data } = body ?? {};
    if (typeof room === "string" && typeof event === "string" && ioRef) {
      ioRef.to(room).emit(event, data);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(400);
    res.end();
    return;
  }

  res.writeHead(404);
  res.end();
});

let ioRef = null;

const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGINS,
    credentials: true,
  },
  transports: ["websocket", "polling"],
});
ioRef = io;

if (REDIS_URL) {
  const pubClient = new Redis(REDIS_URL);
  const subClient = pubClient.duplicate();
  pubClient.on("error", (error) =>
    console.error("[realtime][redis][pub]", error.message)
  );
  subClient.on("error", (error) =>
    console.error("[realtime][redis][sub]", error.message)
  );
  io.adapter(createAdapter(pubClient, subClient));
  console.log("[realtime] using Redis adapter for horizontal scaling");
} else {
  console.warn(
    "[realtime] REDIS_URL not set — using single-instance in-memory adapter"
  );
}

io.use(async (socket, next) => {
  const user = await authenticate(socket);
  if (!user) {
    next(new Error("unauthorized"));
    return;
  }
  socket.data.user = user;
  next();
});

io.on("connection", (socket) => {
  const user = socket.data.user;
  socket.join(`user:${user.id}`);

  socket.broadcast.emit("presence:online", {
    id: user.id,
    username: user.username,
  });

  socket.on("channel:join", async (payload) => {
    const channel = payload?.channel;
    if (typeof channel !== "string" || !/^[a-z_]+:[A-Za-z0-9_-]+$/.test(channel)) return;
    if (!(await authorizeChannel(socket, channel))) return;
    socket.join(channel);
    broadcastPresence(io, channel);
  });

  socket.on("channel:leave", (payload) => {
    const channel = payload?.channel;
    if (typeof channel === "string") {
      socket.leave(channel);
      broadcastPresence(io, channel);
    }
  });

  socket.on("typing", (payload) => {
    const channel = payload?.channel;
    if (typeof channel === "string" && channel.length <= 160) {
      socket.to(channel).emit("typing", { channel, userId: user.id });
    }
  });

  socket.on("chat:join", (payload) => {
    const conversationId = payload?.conversationId;
    if (typeof conversationId === "string" && conversationId.length <= 128) {
      socket.join(`conversation:${conversationId}`);
    }
  });

  socket.on("chat:leave", (payload) => {
    const conversationId = payload?.conversationId;
    if (typeof conversationId === "string") {
      socket.leave(`conversation:${conversationId}`);
    }
  });

  socket.on("chat:typing", (payload) => {
    const conversationId = payload?.conversationId;
    if (typeof conversationId === "string") {
      socket
        .to(`conversation:${conversationId}`)
        .emit("chat:typing", { conversationId, userId: user.id });
    }
  });

  socket.on("chat:message", (payload) => {
    const conversationId = payload?.conversationId;
    const content =
      typeof payload?.content === "string" ? payload.content.trim() : "";

    if (
      typeof conversationId !== "string" ||
      conversationId.length > 128 ||
      !content ||
      content.length > MAX_MESSAGE_LENGTH
    ) {
      socket.emit("chat:error", { message: "Invalid message payload" });
      return;
    }

    const message = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      conversationId,
      content,
      sender: { id: user.id, username: user.username },
      createdAt: new Date().toISOString(),
    };

    // Persisted chat goes through the Next API + /internal/emit. This relay
    // remains for backwards compatibility with older clients.
    realtimeCounters.messages += 1;
    io.to(`conversation:${conversationId}`).emit("chat:message", message);
  });

  socket.on("disconnect", () => {
    realtimeCounters.disconnects += 1;
    socket.broadcast.emit("presence:offline", {
      id: user.id,
      username: user.username,
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`[realtime] Socket.IO server listening on :${PORT}`);
});

// Graceful shutdown: stop accepting, close sockets, flush, then exit.
let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[realtime] ${signal} received, shutting down…`);
  try {
    io.close();
  } catch {
    // already closed
  }
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
