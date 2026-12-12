"use client";

import { useReportWebVitals } from "next/web-vitals";

/** Map a concrete path to its route template (low cardinality, no raw ids). */
export function toRouteTemplate(pathname: string): string {
  const withId = (prefix: string, template: string) =>
    pathname.startsWith(prefix) ? template : null;
  return (
    withId("/wishes/", "/wishes/[publicId]") ??
    withId("/wish/", "/wish/[wishId]") ??
    withId("/thread/", "/thread/[threadId]") ??
    withId("/u/", "/u/[username]") ??
    withId("/user/", "/user/[username]") ??
    withId("/connections/", "/connections/[connectionId]") ??
    withId("/nearby/", "/nearby/[roomId]") ??
    withId("/verify/", "/verify/[username]") ??
    pathname
  );
}

/** Reports LCP/INP/CLS/TTFB to /api/vitals (beacon when available). */
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (!["CLS", "INP", "LCP", "TTFB"].includes(metric.name)) return;
    const route = toRouteTemplate(window.location.pathname);
    const device = window.matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop";
    const payload = JSON.stringify({ name: metric.name, value: metric.value, route, device });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/vitals", new Blob([payload], { type: "application/json" }));
    } else {
      void fetch("/api/vitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    }
  });
  return null;
}
