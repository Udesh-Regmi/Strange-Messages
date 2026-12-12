/**
 * Nearby rooms configuration.
 * Kill switch: set `enabled` to false to turn the whole feature off
 * (pages show "unavailable", APIs return 503, sockets cannot join rooms).
 */

export const nearbyConfig = {
  enabled: true,
  /** Messages expire after this many hours (Mongo TTL index). */
  messageTtlHours: 24,
  /** Seconds between messages per user per room (slow mode). */
  slowModeSeconds: 10,
  maxMessageLength: 500,
  /** Presence heartbeat freshness window, minutes. */
  presenceWindowMinutes: 3,
  /** Repeat-offender auto-mute after this many actioned reports. */
  autoMuteReportCount: 3,
  autoMuteHours: 24,
  topicRooms: [
    { id: "topic-study", label: "Study together", topic: "Study & career" },
    { id: "topic-music", label: "Music & films", topic: "Music & films" },
    { id: "topic-food", label: "Food & chiya", topic: "Food & chiya" },
    { id: "topic-games", label: "Games & play", topic: "Games & play" },
  ] as const,
} as const;

export type NearbyTopicRoom = (typeof nearbyConfig.topicRooms)[number];

/** Coarse city centroids used ONLY on-device to suggest an area. Never sent to the server. */
export const cityCentroids: Record<string, { lat: number; lng: number }> = {
  Kathmandu: { lat: 27.7172, lng: 85.324 },
  Lalitpur: { lat: 27.6644, lng: 85.3188 },
  Bhaktapur: { lat: 27.6722, lng: 85.4278 },
  Pokhara: { lat: 28.2096, lng: 83.9856 },
  Butwal: { lat: 27.7006, lng: 83.4477 },
  Chitwan: { lat: 27.7083, lng: 84.4535 },
  Dharan: { lat: 26.8122, lng: 87.2849 },
  Biratnagar: { lat: 26.4526, lng: 87.2718 },
  Birgunj: { lat: 27.0109, lng: 84.8798 },
  Nepalgunj: { lat: 28.05, lng: 81.6172 },
};

export function nearestCity(lat: number, lng: number): string | null {
  let best: string | null = null;
  let bestDist = Infinity;
  for (const [city, point] of Object.entries(cityCentroids)) {
    const dist = Math.hypot(lat - point.lat, lng - point.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = city;
    }
  }
  return bestDist < 1.2 ? best : null;
}
