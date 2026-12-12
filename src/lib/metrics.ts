import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from "prom-client";

/**
 * Prometheus metrics (Phase 9). The registry + metric instances live on
 * globalThis so hot reloads never register twice. Route labels are always
 * TEMPLATES (/wishes/[publicId]), never raw ids — cardinality stays low.
 */
type MetricsStore = {
  registry: Registry;
  httpDuration: Histogram<string>;
  httpTotal: Counter<string>;
  vitals: Record<"LCP" | "INP" | "CLS" | "TTFB", Histogram<string>>;
  wishesCreated: Counter<string>;
  wishViews: Counter<string>;
  wishRevealsCompleted: Counter<string>;
  loves: Counter<string>;
  feedRequests: Counter<string>;
  reports: Counter<string>;
  rateLimitHits: Counter<string>;
  threadsCreated: Counter<string>;
  repliesCreated: Counter<string>;
  connectionRequests: Counter<string>;
  chatMessages: Counter<string>;
  activeRealtimeConnections: Gauge<string>;
  activeRooms: Gauge<string>;
};

declare global {
  // eslint-disable-next-line no-var
  var __strangeMetrics: MetricsStore | undefined;
}

function createStore(): MetricsStore {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry });

  const httpDuration = new Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request duration in seconds by route template",
    labelNames: ["route", "method", "status_class"],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [registry],
  });
  const httpTotal = new Counter({
    name: "http_requests_total",
    help: "Total HTTP requests by route template",
    labelNames: ["route", "method", "status_class"],
    registers: [registry],
  });
  const makeVitals = (name: string) =>
    new Histogram({
      name,
      help: `${name} web vital by route template and device`,
      labelNames: ["route", "device"],
      buckets: [0.1, 0.5, 1, 2.5, 5, 10],
      registers: [registry],
    });

  return {
    registry,
    httpDuration,
    httpTotal,
    vitals: {
      LCP: makeVitals("web_vitals_lcp_seconds"),
      INP: makeVitals("web_vitals_inp_seconds"),
      CLS: makeVitals("web_vitals_cls"),
      TTFB: makeVitals("web_vitals_ttfb_seconds"),
    },
    wishesCreated: new Counter({ name: "wishes_created_total", help: "Wishes created", labelNames: ["visibility"], registers: [registry] }),
    wishViews: new Counter({ name: "wish_views_total", help: "Wish views by audience", labelNames: ["audience"], registers: [registry] }),
    wishRevealsCompleted: new Counter({ name: "wish_reveals_completed_total", help: "Wish reveal sequences completed", registers: [registry] }),
    loves: new Counter({ name: "loves_total", help: "Love toggles that added a love", registers: [registry] }),
    feedRequests: new Counter({ name: "feed_requests_total", help: "Feed requests", registers: [registry] }),
    reports: new Counter({ name: "reports_total", help: "Reports filed", registers: [registry] }),
    rateLimitHits: new Counter({ name: "rate_limit_hits_total", help: "Rate limit rejections by policy", labelNames: ["policy"], registers: [registry] }),
    threadsCreated: new Counter({ name: "threads_created_total", help: "Threads created", registers: [registry] }),
    repliesCreated: new Counter({ name: "replies_created_total", help: "Thread replies created", registers: [registry] }),
    connectionRequests: new Counter({ name: "connection_requests_total", help: "Connection requests sent", registers: [registry] }),
    chatMessages: new Counter({ name: "chat_messages_total", help: "Chat messages sent (app tier)", registers: [registry] }),
    activeRealtimeConnections: new Gauge({ name: "active_realtime_connections", help: "Active realtime connections (set by realtime scrape join)", registers: [registry] }),
    activeRooms: new Gauge({ name: "active_rooms", help: "Active realtime rooms", registers: [registry] }),
  };
}

export const metrics: MetricsStore = (globalThis.__strangeMetrics ??= createStore());

export function statusClass(status: number): string {
  return `${Math.floor(status / 100)}xx`;
}

export function recordHttp(route: string, method: string, status: number, seconds: number) {
  const labels = { route, method: method.toUpperCase(), status_class: statusClass(status) };
  metrics.httpTotal.inc(labels);
  metrics.httpDuration.observe(labels, seconds);
}

/** Wrap a route handler with HTTP metrics. `route` must be the TEMPLATE. */
export function withMetrics<A extends unknown[]>(
  route: string,
  handler: (...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args: A) => {
    const start = performance.now();
    const request = args[0] as Request | undefined;
    const method = request?.method ?? "GET";
    try {
      const response = await handler(...args);
      recordHttp(route, method, response.status, (performance.now() - start) / 1000);
      return response;
    } catch (error) {
      recordHttp(route, method, 500, (performance.now() - start) / 1000);
      throw error;
    }
  };
}

/** Business counters — one helper each, safe to call anywhere. */
export const business = {
  wishCreated(visibility: string) {
    metrics.wishesCreated.inc({ visibility });
  },
  wishView(audience: "link" | "public") {
    metrics.wishViews.inc({ audience });
  },
  wishRevealCompleted() {
    metrics.wishRevealsCompleted.inc();
  },
  love() {
    metrics.loves.inc();
  },
  feedRequest() {
    metrics.feedRequests.inc();
  },
  report() {
    metrics.reports.inc();
  },
  rateLimitHit(policy: string) {
    metrics.rateLimitHits.inc({ policy });
  },
  threadCreated() {
    metrics.threadsCreated.inc();
  },
  replyCreated() {
    metrics.repliesCreated.inc();
  },
  connectionRequest() {
    metrics.connectionRequests.inc();
  },
  chatMessage() {
    metrics.chatMessages.inc();
  },
};
