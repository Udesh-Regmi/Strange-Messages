const isDev = process.env.NODE_ENV !== "production";
const realtimeOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_REALTIME_URL
      ? new URL(process.env.NEXT_PUBLIC_REALTIME_URL).origin
      : "";
  } catch {
    return "";
  }
})();

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://utfs.io https://*.ufs.sh https://scontent-atl3-1.xx.fbcdn.net https://images.unsplash.com https://lh3.googleusercontent.com https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self' https://utfs.io https://*.uploadthing.com https://*.ufs.sh${realtimeOrigin ? ` ${realtimeOrigin} ${realtimeOrigin.replace(/^https:/, "wss:")}` : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "utfs.io" },
      { protocol: "https", hostname: "*.ufs.sh" },
      { protocol: "https", hostname: "scontent-atl3-1.xx.fbcdn.net" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
  // Legacy URLs keep working: permanent 308 redirects for pages,
  // rewrites for the old API paths (method-preserving).
  async redirects() {
    return [
      { source: "/birthday-wish", destination: "/wish", permanent: true },
      { source: "/birthday/:wishId", destination: "/wish/:wishId", permanent: true },
      { source: "/chautari", destination: "/thread", permanent: true },
      { source: "/chautari/:threadId", destination: "/thread/:threadId", permanent: true },
      { source: "/threads", destination: "/thread", permanent: true },
      { source: "/threads/:threadId", destination: "/thread/:threadId", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/birthday-wish", destination: "/api/wish" },
      { source: "/api/chautari/threads", destination: "/api/threads" },
      { source: "/api/chautari/threads/:path*", destination: "/api/threads/:path*" },
      { source: "/api/chautari/replies/:path*", destination: "/api/threads/replies/:path*" },
      { source: "/api/chautari/reactions", destination: "/api/threads/reactions" },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ],
      },
    ];
  },
};

export default nextConfig;
