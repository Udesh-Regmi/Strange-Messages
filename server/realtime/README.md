# Realtime service (Socket.IO)

Standalone Node service for chat + nearby-room live updates. The Next.js app
persists everything to MongoDB first, then asks this service to broadcast via
`POST /internal/emit`. If this service is down, the web app keeps working
through HTTP polling — sockets are an enhancement, never the source of truth.

## Run locally

```bash
npm run realtime:dev        # or: npm run realtime
npm run realtime:start      # production mode
```

## Environment

| Variable | Used by | Meaning |
|---|---|---|
| `REALTIME_PORT` | this service | Port to listen on (default 4001) |
| `REDIS_URL` | this service | Redis pub/sub adapter for multi-instance scaling (optional) |
| `CORS_ORIGIN` | this service | Comma-separated allowed web origins |
| `NEXTAUTH_SECRET` | both | Verifies the NextAuth session cookie on socket connect |
| `NEXT_PUBLIC_APP_URL` / `NEXTAUTH_URL` | this service | Web app origin used for channel membership checks (`/api/realtime/authorize`) |
| `REALTIME_INTERNAL_SECRET` | both | Shared secret for `/internal/emit` (falls back to `NEXTAUTH_SECRET`) |
| `REALTIME_URL` | web app | This service's base URL for server-to-server emit |
| `NEXT_PUBLIC_REALTIME_URL` | browser | Public URL of this service (set in the web app's env) |

## Behind Cloudflare Tunnel (e.g. Raspberry Pi)

```bash
# expose only this port, nothing else
cloudflared tunnel --url http://localhost:4001
```

Then set `NEXT_PUBLIC_REALTIME_URL=https://<your-tunnel-hostname>` and
`REALTIME_URL=http://localhost:4001` in the web app environment, and add the
tunnel hostname to `CORS_ORIGIN`.

## Notes

- Sockets must present a valid NextAuth cookie; unknown users are rejected.
- Joining a `conversation:<connectionId>` or `room:<roomId>` channel is
  checked against the web app (`/api/realtime/authorize`) when the app URL
  is configured.
- Presence counts are emitted as `presence` events per channel.
