/**
 * Celebration presets — the single place occasions, relationships and
 * per-combination celebration styles live. The client only ever receives a
 * `celebrationPresetId` resolved on the server; raw occasion/relationship
 * pairs never need to leave the server for public audiences.
 */

export const occasionValues = [
  "birthday",
  "anniversary",
  "dashain",
  "tihar",
  "holi",
  "teej",
  "bhaiTika",
  "nayaBarsa",
  "graduation",
  "thankYou",
  "apology",
  "justBecause",
] as const;
export type OccasionValue = (typeof occasionValues)[number];

export const occasionLabels: Record<OccasionValue, string> = {
  birthday: "Birthday",
  anniversary: "Anniversary",
  dashain: "Dashain",
  tihar: "Tihar",
  holi: "Holi",
  teej: "Teej",
  bhaiTika: "Bhai Tika",
  nayaBarsa: "Naya Barsa",
  graduation: "Graduation",
  thankYou: "Thank you",
  apology: "Apology",
  justBecause: "Just because",
};

/** Legacy stored values mapped onto canonical ones (safe migration). */
export const legacyOccasionMap: Record<string, OccasionValue> = {
  valentine: "anniversary",
  propose: "anniversary",
  casual: "justBecause",
  birthday: "birthday",
  anniversary: "anniversary",
};

export function normalizeOccasion(value?: string | null): OccasionValue {
  if (!value) return "justBecause";
  if ((occasionValues as readonly string[]).includes(value)) {
    return value as OccasionValue;
  }
  return legacyOccasionMap[value] ?? "justBecause";
}

export const relationshipValues = [
  "friend",
  "bestFriend",
  "partner",
  "sibling",
  "parent",
  "relative",
  "teacher",
  "colleague",
  "crush",
  "other",
] as const;
export type RelationshipValue = (typeof relationshipValues)[number];

export const relationshipLabels: Record<RelationshipValue, string> = {
  friend: "Friend",
  bestFriend: "Best friend",
  partner: "Partner",
  sibling: "Sibling",
  parent: "Parent",
  relative: "Relative",
  teacher: "Teacher",
  colleague: "Colleague",
  crush: "Secret crush",
  other: "Someone special",
};

/** Legacy stored values mapped onto canonical ones (safe migration). */
export const legacyRelationshipMap: Record<string, RelationshipValue> = {
  lover: "partner",
  girlFriend: "partner",
  boyFriend: "partner",
  husband: "partner",
  sister: "sibling",
  brother: "sibling",
  mother: "parent",
  father: "parent",
  one_sided: "crush",
  nothing: "other",
  friend: "friend",
  bestFriend: "bestFriend",
};

export function normalizeRelationship(value?: string | null): RelationshipValue {
  if (!value) return "other";
  if ((relationshipValues as readonly string[]).includes(value)) {
    return value as RelationshipValue;
  }
  return legacyRelationshipMap[value] ?? "other";
}

export const particleShapes = [
  "paperStrips",
  "circles",
  "stars",
  "petals",
  "diyaSparks",
  "lanterns",
  "snowDust",
] as const;
export type ParticleShape = (typeof particleShapes)[number];

/**
 * Palette tint keys. `accent`, `ink` and `muted` resolve to design tokens;
 * the rest are one-tint extras chosen to sit quietly on whitish/blackish.
 */
export const celebrationTints = {
  accent: "hsl(var(--primary))",
  ink: "hsl(var(--foreground))",
  muted: "hsl(var(--muted-foreground))",
  sage: "#7D9B8F",
  sand: "#C8B088",
  clay: "#C08A7E",
  gold: "#B08D57",
} as const;
export type CelebrationTintKey = keyof typeof celebrationTints;

export type CelebrationPreset = {
  id: string;
  shapes: ParticleShape[];
  particleCount: number;
  /** Physics, all relative units consumed by ParticleField. */
  gravity: number;
  drift: number;
  spin: number;
  burstAngle: number;
  palette: CelebrationTintKey[];
  intro: "envelope" | "curtain" | "fade";
  reveal: "lines" | "words";
  /** Key into copy.celebration.captions for the small caption line. */
  captionTone: string;
  finale: "settle" | "sparkle" | "petals";
};

function preset(partial: Partial<CelebrationPreset> & { id: string }): CelebrationPreset {
  return {
    shapes: ["paperStrips", "circles"],
    particleCount: 90,
    gravity: 1,
    drift: 0.4,
    spin: 1,
    burstAngle: 110,
    palette: ["accent", "ink", "muted", "sand"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "warm",
    finale: "settle",
    ...partial,
  };
}

export const globalCelebrationPreset = preset({ id: "global-default" });

/** One default per occasion. */
export const occasionCelebrationPresets: Partial<Record<OccasionValue, CelebrationPreset>> = {
  birthday: preset({
    id: "birthday-default",
    shapes: ["paperStrips", "circles", "stars"],
    particleCount: 110,
    palette: ["accent", "gold", "ink", "sand"],
    intro: "envelope",
    reveal: "words",
    captionTone: "birthday",
    finale: "sparkle",
  }),
  anniversary: preset({
    id: "anniversary-default",
    shapes: ["petals", "circles"],
    particleCount: 80,
    gravity: 0.55,
    drift: 0.7,
    palette: ["clay", "accent", "sand", "muted"],
    intro: "curtain",
    reveal: "lines",
    captionTone: "anniversary",
    finale: "petals",
  }),
  dashain: preset({
    id: "dashain-default",
    shapes: ["petals", "paperStrips"],
    particleCount: 100,
    gravity: 0.8,
    palette: ["sage", "gold", "accent", "sand"],
    intro: "curtain",
    reveal: "lines",
    captionTone: "dashain",
    finale: "petals",
  }),
  tihar: preset({
    id: "tihar-default",
    shapes: ["diyaSparks", "lanterns", "circles"],
    particleCount: 90,
    gravity: 0.35,
    drift: 0.5,
    spin: 0.6,
    palette: ["gold", "accent", "sand", "ink"],
    intro: "fade",
    reveal: "lines",
    captionTone: "tihar",
    finale: "sparkle",
  }),
  holi: preset({
    id: "holi-default",
    shapes: ["circles", "paperStrips"],
    particleCount: 120,
    gravity: 0.9,
    drift: 0.9,
    spin: 1.4,
    palette: ["clay", "sage", "gold", "accent"],
    intro: "curtain",
    reveal: "words",
    captionTone: "holi",
    finale: "settle",
  }),
  teej: preset({
    id: "teej-default",
    shapes: ["petals", "lanterns"],
    particleCount: 75,
    gravity: 0.5,
    drift: 0.6,
    palette: ["clay", "gold", "sage", "muted"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "teej",
    finale: "petals",
  }),
  bhaiTika: preset({
    id: "bhaitika-default",
    shapes: ["diyaSparks", "petals"],
    particleCount: 85,
    gravity: 0.45,
    palette: ["gold", "sage", "accent", "sand"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "bhaitika",
    finale: "petals",
  }),
  nayaBarsa: preset({
    id: "nayabarsa-default",
    shapes: ["paperStrips", "stars", "circles"],
    particleCount: 110,
    palette: ["accent", "sage", "gold", "ink"],
    intro: "curtain",
    reveal: "words",
    captionTone: "newyear",
    finale: "sparkle",
  }),
  graduation: preset({
    id: "graduation-default",
    shapes: ["paperStrips", "stars"],
    particleCount: 95,
    gravity: 1.1,
    palette: ["ink", "accent", "gold", "muted"],
    intro: "envelope",
    reveal: "words",
    captionTone: "graduation",
    finale: "settle",
  }),
  thankYou: preset({
    id: "thankyou-default",
    shapes: ["petals", "circles"],
    particleCount: 70,
    gravity: 0.5,
    drift: 0.6,
    palette: ["sage", "accent", "sand", "muted"],
    intro: "fade",
    reveal: "lines",
    captionTone: "thanks",
    finale: "petals",
  }),
  apology: preset({
    id: "apology-default",
    shapes: ["snowDust", "petals"],
    particleCount: 55,
    gravity: 0.3,
    drift: 0.4,
    spin: 0.5,
    palette: ["muted", "accent", "sand"],
    intro: "fade",
    reveal: "lines",
    captionTone: "sorry",
    finale: "settle",
  }),
  justBecause: preset({
    id: "justbecause-default",
    shapes: ["paperStrips", "circles", "petals"],
    particleCount: 85,
    palette: ["accent", "sand", "sage", "ink"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "warm",
    finale: "settle",
  }),
};

/** Exact occasion+relationship combinations. Key format: `${occasion}:${relationship}`. */
export const combinationCelebrationPresets: Record<string, CelebrationPreset> = {
  "birthday:partner": preset({
    id: "birthday-partner",
    shapes: ["petals", "stars", "circles"],
    particleCount: 100,
    gravity: 0.6,
    drift: 0.7,
    palette: ["clay", "accent", "gold", "sand"],
    intro: "envelope",
    reveal: "words",
    captionTone: "birthdayPartner",
    finale: "petals",
  }),
  "birthday:crush": preset({
    id: "birthday-crush",
    shapes: ["stars", "petals"],
    particleCount: 80,
    gravity: 0.45,
    palette: ["clay", "accent", "muted"],
    intro: "curtain",
    reveal: "words",
    captionTone: "birthdayCrush",
    finale: "sparkle",
  }),
  "birthday:parent": preset({
    id: "birthday-parent",
    shapes: ["petals", "paperStrips"],
    particleCount: 85,
    gravity: 0.65,
    palette: ["gold", "sage", "sand", "accent"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "birthdayParent",
    finale: "petals",
  }),
  "birthday:sibling": preset({
    id: "birthday-sibling",
    shapes: ["paperStrips", "circles", "diyaSparks"],
    particleCount: 105,
    palette: ["accent", "gold", "sage", "ink"],
    intro: "curtain",
    reveal: "words",
    captionTone: "birthdaySibling",
    finale: "sparkle",
  }),
  "birthday:bestFriend": preset({
    id: "birthday-bestfriend",
    shapes: ["paperStrips", "stars", "circles"],
    particleCount: 120,
    drift: 0.7,
    spin: 1.3,
    palette: ["accent", "gold", "sand", "clay"],
    intro: "curtain",
    reveal: "words",
    captionTone: "birthdayBestFriend",
    finale: "sparkle",
  }),
  "anniversary:partner": preset({
    id: "anniversary-partner",
    shapes: ["petals", "lanterns"],
    particleCount: 85,
    gravity: 0.5,
    drift: 0.7,
    palette: ["clay", "gold", "accent", "sand"],
    intro: "curtain",
    reveal: "lines",
    captionTone: "anniversaryPartner",
    finale: "petals",
  }),
  "tihar:sibling": preset({
    id: "tihar-sibling",
    shapes: ["diyaSparks", "petals", "lanterns"],
    particleCount: 95,
    gravity: 0.4,
    palette: ["gold", "clay", "sand", "sage"],
    intro: "fade",
    reveal: "lines",
    captionTone: "tiharSibling",
    finale: "petals",
  }),
  "bhaitika:sibling": preset({
    id: "bhaitika-sibling",
    shapes: ["diyaSparks", "petals"],
    particleCount: 90,
    gravity: 0.4,
    palette: ["gold", "sage", "clay", "sand"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "bhaiTikaSibling",
    finale: "petals",
  }),
  "dashain:parent": preset({
    id: "dashain-parent",
    shapes: ["petals", "lanterns"],
    particleCount: 80,
    gravity: 0.6,
    palette: ["sage", "gold", "sand", "muted"],
    intro: "curtain",
    reveal: "lines",
    captionTone: "dashainParent",
    finale: "petals",
  }),
  "holi:friend": preset({
    id: "holi-friend",
    shapes: ["circles", "paperStrips"],
    particleCount: 125,
    drift: 0.9,
    spin: 1.5,
    palette: ["clay", "sage", "gold", "accent"],
    intro: "curtain",
    reveal: "words",
    captionTone: "holiFriend",
    finale: "settle",
  }),
  "graduation:teacher": preset({
    id: "graduation-teacher",
    shapes: ["stars", "paperStrips"],
    particleCount: 85,
    palette: ["accent", "ink", "gold", "muted"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "graduationTeacher",
    finale: "settle",
  }),
  "apology:partner": preset({
    id: "apology-partner",
    shapes: ["petals", "snowDust"],
    particleCount: 60,
    gravity: 0.35,
    drift: 0.5,
    palette: ["clay", "muted", "sand"],
    intro: "fade",
    reveal: "lines",
    captionTone: "sorryPartner",
    finale: "settle",
  }),
  "apology:friend": preset({
    id: "apology-friend",
    shapes: ["snowDust", "circles"],
    particleCount: 55,
    gravity: 0.4,
    palette: ["sage", "muted", "accent"],
    intro: "fade",
    reveal: "lines",
    captionTone: "sorryFriend",
    finale: "settle",
  }),
  "thankYou:teacher": preset({
    id: "thankyou-teacher",
    shapes: ["petals", "stars"],
    particleCount: 70,
    gravity: 0.55,
    palette: ["sage", "gold", "accent", "sand"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "thanksTeacher",
    finale: "petals",
  }),
  "teej:partner": preset({
    id: "teej-partner",
    shapes: ["petals", "diyaSparks"],
    particleCount: 75,
    gravity: 0.5,
    palette: ["gold", "clay", "sand", "accent"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "teej",
    finale: "petals",
  }),
  "nayaBarsa:bestFriend": preset({
    id: "nayabarsa-bestfriend",
    shapes: ["paperStrips", "stars"],
    particleCount: 95,
    gravity: 0.9,
    palette: ["accent", "gold", "sage"],
    intro: "curtain",
    reveal: "words",
    captionTone: "newyear",
    finale: "sparkle",
  }),
  "justBecause:friend": preset({
    id: "justbecause-friend",
    shapes: ["circles", "petals"],
    particleCount: 60,
    gravity: 0.6,
    palette: ["sage", "sand", "accent"],
    intro: "fade",
    reveal: "lines",
    captionTone: "warm",
    finale: "settle",
  }),
  "holi:sibling": preset({
    id: "holi-sibling",
    shapes: ["paperStrips", "circles"],
    particleCount: 110,
    gravity: 1.1,
    palette: ["clay", "gold", "sage", "sand"],
    intro: "curtain",
    reveal: "words",
    captionTone: "holi",
    finale: "sparkle",
  }),
  "graduation:parent": preset({
    id: "graduation-parent",
    shapes: ["stars", "paperStrips"],
    particleCount: 90,
    gravity: 0.8,
    palette: ["gold", "sage", "accent"],
    intro: "curtain",
    reveal: "lines",
    captionTone: "graduation",
    finale: "sparkle",
  }),
  "thankYou:friend": preset({
    id: "thankyou-friend",
    shapes: ["petals", "circles"],
    particleCount: 65,
    gravity: 0.55,
    palette: ["sage", "gold", "sand"],
    intro: "envelope",
    reveal: "lines",
    captionTone: "thanks",
    finale: "petals",
  }),
};

/** Short message starters per occasion (Phase F2). Keyed by occasion, relationship-aware fallback in lib. */
export const wishStarters: Partial<Record<OccasionValue, string[]>> = {
  birthday: [
    "Another year of you — and the world is better for it.",
    "Today we celebrate the day you arrived. Thank you for staying.",
    "May this year be gentle with you, in all the ways you deserve.",
  ],
  anniversary: [
    "Another year of choosing each other. That is no small thing.",
    "Thank you for every ordinary day you made feel like home.",
  ],
  dashain: [
    "May this Dashain bring you rest, family and quiet joy.",
    "Wishing you tika, blessings and time with the people you love.",
  ],
  tihar: [
    "May your home glow a little brighter this Tihar.",
    "Thinking of you in the light of these small diyas.",
  ],
  holi: [
    "May your year be as kind and colourful as you make mine.",
    "Sending you colour, laughter and a very good day.",
  ],
  teej: [
    "Thinking of you today. May your prayers be heard gently.",
    "Wishing you strength, calm and a beautiful Teej.",
  ],
  bhaiTika: [
    "For the bond that protects, teases and always shows up.",
    "May this Bhai Tika be the start of a safe and happy year for you.",
  ],
  nayaBarsa: [
    "A new year, and I am glad you are in it.",
    "May this Naya Barsa bring you health, work you enjoy, and people who care.",
  ],
  graduation: [
    "You worked for this. Look at you, standing in it.",
    "Caps off to every late night that led here.",
  ],
  thankYou: [
    "I do not say this enough, so here it is plainly: thank you.",
    "Your kindness changed an ordinary week for me.",
  ],
  apology: [
    "I am sorry. You deserved better from me that day.",
    "No excuses — just sorry, and I will do better.",
  ],
  justBecause: [
    "No reason. Just wanted you to know you matter to me.",
    "Saw something today that reminded me of you.",
  ],
};

/** Feed ranking constants (Phase C). */
export const feedRanking = {
  /** score = loves / (ageHours + offset) ^ exponent */
  ageOffsetHours: 2,
  exponent: 1.5,
  weekWindowHours: 24 * 7,
} as const;

/** Feature flags for round-2 features. Flip one value to disable a feature everywhere. */
export const wishFeatures = {
  groupWish: true,
  wishStarters: true,
  secretSender: true,
  downloadImage: true,
  yearlyReminder: true,
  wishInsights: true,
  songNote: true,
  wishOfTheWeek: true,
  loves: true,
} as const;
