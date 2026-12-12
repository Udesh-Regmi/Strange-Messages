import {
  safetyConfig,
  type WordFilterFeature,
  type WordFilterMode,
} from "@/config/safety";

export type TextAnalysis = {
  linkCount: number;
  hasPhone: boolean;
  hasEmail: boolean;
  isSpammy: boolean;
};

export type FilterResult = {
  text: string;
  blocked: boolean;
  flagged: boolean;
  matchedWords: string[];
  reasons: string[];
  analysis: TextAnalysis;
};

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const LINK_RE = /(https?:\/\/|www\.)[^\s]+/gi;
/** Loose phone pattern: optional +, digits with spaces/dashes, 9+ digits total. */
const PHONE_RE = /\+?\d[\d\s-]{7,}\d/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function analyzeText(text: string): TextAnalysis {
  const links = text.match(LINK_RE) ?? [];
  const emails = text.match(EMAIL_RE) ?? [];
  const phoneCandidates = text.match(PHONE_RE) ?? [];
  const hasPhone = phoneCandidates.some(
    (candidate) => candidate.replace(/\D/g, "").length >= 9
  );

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  const repeatedWord = [...counts.values()].some(
    (count) => count > safetyConfig.wordFilter.maxRepeatedWord
  );
  const repeatedChar = /(.)\1{5,}/.test(text);

  return {
    linkCount: links.length,
    hasPhone,
    hasEmail: emails.length > 0,
    isSpammy: repeatedWord || repeatedChar,
  };
}

function findBlockedWords(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  return safetyConfig.wordFilter.blockedWords.filter((word) =>
    new RegExp(`\\b${escapeRegExp(word)}\\b`).test(lower)
  );
}

function maskWords(text: string, words: string[]): string {
  let result = text;
  for (const word of words) {
    result = result.replace(new RegExp(`\\b${escapeRegExp(word)}\\b`, "gi"), "***");
  }
  return result;
}

function maskContactInfo(text: string): string {
  return text
    .replace(EMAIL_RE, "***")
    .replace(PHONE_RE, (candidate) =>
      candidate.replace(/\D/g, "").length >= 9 ? "***" : candidate
    );
}

/**
 * Applies the feature's configured mode:
 * - block: reject (blocked = true, caller returns a clear message)
 * - mask:  hidden words (and contact info in anonymous spaces) become ***
 * - flag:  text passes, flagged = true (sends it to the report queue)
 */
export function filterText(
  text: string,
  mode: WordFilterMode,
  options: { maskContactInfo?: boolean } = {}
): FilterResult {
  const matchedWords = [...findBlockedWords(text)];
  const analysis = analyzeText(text);
  const reasons: string[] = [];
  if (matchedWords.length > 0) reasons.push("blocked_words");
  if (analysis.hasEmail) reasons.push("email");
  if (analysis.hasPhone) reasons.push("phone");
  if (analysis.linkCount > safetyConfig.wordFilter.maxLinksBeforeFlag) reasons.push("many_links");
  if (analysis.isSpammy) reasons.push("spam_pattern");

  let resultText = text;
  let blocked = false;
  let flagged = false;

  if (matchedWords.length > 0) {
    if (mode === "block") blocked = true;
    else if (mode === "mask") resultText = maskWords(resultText, matchedWords);
    else flagged = true;
  }

  const shouldMaskContact =
    options.maskContactInfo ?? safetyConfig.wordFilter.maskContactInfoInAnonymous;
  if (shouldMaskContact && (analysis.hasEmail || analysis.hasPhone)) {
    if (mode === "block") blocked = true;
    else if (mode === "mask") resultText = maskContactInfo(resultText);
    else flagged = true;
  }

  if (reasons.includes("many_links") || reasons.includes("spam_pattern")) {
    flagged = true;
  }

  return { text: resultText, blocked, flagged, matchedWords, reasons, analysis };
}

/** Convenience: applies the mode configured for a feature in safetyConfig. */
export function filterForFeature(feature: WordFilterFeature, text: string): FilterResult {
  return filterText(text, safetyConfig.wordFilter.modes[feature]);
}
