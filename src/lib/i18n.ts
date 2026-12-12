import { copy } from "@/config/copy";

export type Lang = "en" | "ne";

type DeepPartial<T> = T extends string
  ? string
  : T extends readonly string[]
    ? string[]
    : T extends readonly unknown[]
      ? T
      : T extends object
        ? { [K in keyof T]?: DeepPartial<T[K]> }
        : T;

/** Nepali overrides. Anything missing falls back to English (copy.ts). */
export const copyNe: DeepPartial<typeof copy> = {
  common: {
    signIn: "साइन इन",
    signUp: "खाता बनाउनुहोस्",
    logOut: "लगआउट",
    openMenu: "मेनु खोल्नुहोस्",
    cancel: "रद्द गर्नुहोस्",
    delete_: "मेटाउनुहोस्",
    tryAgain: "फेरि प्रयास गर्नुहोस्",
    themeLight: "उज्यालो थिममा जानुहोस्",
    themeDark: "गाढा थिममा जानुहोस्",
  },
  nav: {
    home: "गृह",
    feed: "फिड",
    threads: "थ्रेडहरू",
    connections: "जडानहरू",
    nearby: "नजिकै",
    wishSomeone: "कसैलाई शुभकामना",
    dashboard: "ड्यासबोर्ड",
    support: "सहयोग",
    createWish: "शुभकामना बनाउनुहोस्",
    safety: "सुरक्षा",
  },
  footer: {
    exploreHeading: "हेर्नुहोस्",
    sayHelloHeading: "नमस्कार भन्नुहोस्",
    builtLine: "इमानदार, अज्ञात जडानका लागि मायाका साथ बनाइएको।",
    rightsLine: "शब्दको हकदार भावनाहरूका लागि।",
    safetyLink: "हामी तपाईँलाई कसरी सुरक्षित राख्छौँ",
  },
  landing: {
    heroEyebrow: "अज्ञात सन्देश र शुभकामना कार्डहरू",
    heroTitleLine1: "महसुस गरेको कुरा भन्नुहोस्।",
    heroTitleLine2: "अज्ञात रहनुहोस्।",
    heroBody:
      "इमानदार सन्देशहरूका लागि एउटा शान्त लिङ्क। ठूलो स्वरमा कहिल्यै नभनिएका शुभकामनाहरूका लागि एउटा सरल पेज। नाम होइन, शब्दको हकदार भावनाहरूका लागि बनाइएको।",
    heroPrimaryCta: "आफ्नो लिङ्क बनाउनुहोस्",
    heroSecondaryCta: "फिड हेर्नुहोस्",
    trustPoints: ["प्रेषकको पहिचान देखाइँदैन", "प्रयोग गर्न निःशुल्क", "फोनका लागि बनाइएको"],
    phrases: ["दयालु भएर भन्नुहोस्", "अज्ञात, तर लापरबाह होइन", "तपाईँका शब्द, तपाईँको गति"],
    heroVisual: {
      newMessageLabel: "नयाँ अज्ञात सन्देश",
      wishOpenedTitle: "शुभकामना खोलियो",
      wishOpenedBody: "अहिले कसैले मुस्कुराइरहेको छ",
      identityLabel: "पहिचान",
      identityValue: "१००% अज्ञात",
    },
    featuresEyebrow: "सबै एउटै ठाउँमा",
    featuresTitle: "ठूला भावनाहरूका लागि सानो ठाउँ",
    featuresBody: "अज्ञात सन्देशहरू, साझा गर्न मिल्ने शुभकामनाहरू र शान्त सामुदायिक फिड।",
    showcaseEyebrow: "सामुदायिक शुभकामनाहरू",
    showcaseTitle: "भर्खरै बाँडिएका, भर्खरै महसुस गरिएका",
    showcaseSeeAll: "सबै शुभकामनाहरू हेर्नुहोस्",
    faqTitle: "छोटो संस्करण",
    finalEyebrow: "एक मिनेटभन्दा कममा सुरु गर्नुहोस्",
    finalTitle: "कसैले तपाईँलाई केही भन्न चाहेको छ।",
    finalPrimaryCta: "सुरु गर्नुहोस्",
    finalSecondaryCta: "परियोजनालाई सहयोग गर्नुहोस्",
    finalNote: "प्रयोग गर्न निःशुल्क · पहिचान देखाइँदैन",
  },
  landingSections: {
    conversation: {
      eyebrow: "यो कसरी काम गर्छ",
      title: "छोटो कुराकानी",
      turns: [
        { speaker: "question", text: "मैले आफ्नो लिङ्क कसरी पाउने?" },
        { speaker: "answer", text: "साइन अप गर्नुहोस्, ड्यासबोर्ड खोल्नुहोस्, र आफ्नो अज्ञात लिङ्क कपी गर्नुहोस्। जहाँ पनि बाँड्नुहोस्।" },
        { speaker: "question", text: "सन्देश कसले पठायो भनेर मलाई थाहा हुन्छ?" },
        { speaker: "answer", text: "हुँदैन। प्रेषकहरू तपाईँलाई अज्ञात रहन्छन्। तपाईँसम्म शब्दहरू मात्र पुग्छन्।" },
        { speaker: "question", text: "कसैको जन्मदिनका लागि चाहिँ?" },
        { speaker: "answer", text: "फोटो र सन्देशसहित शुभकामना कार्ड बनाउनुहोस्, र एउटा लिङ्क पठाउनुहोस्। उनीहरू तयार भएपछि खोल्छन्।" },
      ] as unknown as typeof copy.landingSections.conversation.turns,
    },
    visibilityChoice: {
      eyebrow: "तपाईँको शुभकामना, तपाईँको रोजाइ",
      title: "कसले देख्ने भन्ने तपाईँले निर्णय गर्नुहुन्छ",
      body: "हरेक शुभकामना लिङ्क हुनेहरूसँग मात्र सुरु हुन्छ। तपाईँले ड्यासबोर्डबाट जुनसुकै बेला परिवर्तन गर्न सक्नुहुन्छ।",
    },
    safetyPromise: {
      eyebrow: "हाम्रो बाचा",
      title: "अज्ञात, तर लापरबाह होइन",
      link: "सुरक्षा कसरी काम गर्छ पढ्नुहोस्",
    },
  },
  feed: {
    eyebrow: "सामुदायिक फिड",
    title: "मानिसहरूले बाँड्न रोजेका शुभकामनाहरू",
    searchPlaceholder: "नाम, भावना वा अवसर खोज्नुहोस्",
    emptyTitle: "फिड पहिलो शुभकामनाको पर्खाइमा छ",
    noMatchTitle: "त्यो खोजसँग मिल्ने शुभकामना छैन",
    createFirst: "पहिलो शुभकामना बनाउनुहोस्",
    filters: [
      { id: "all", label: "सबै शुभकामनाहरू" },
      { id: "birthday", label: "जन्मदिन" },
      { id: "love", label: "माया" },
      { id: "friends", label: "साथीहरू" },
      { id: "family", label: "परिवार" },
    ] as unknown as typeof copy.feed.filters,
  },
  dashboard: {
    eyebrow: "तपाईँको ठाउँ",
    titlePrefix: "फेरि स्वागत छ,",
    communityFeed: "सामुदायिक फिड",
    newWish: "नयाँ शुभकामना",
  },
  wishVisibility: {
    label: "यो शुभकामना कसले देख्न सक्छ?",
    confirmTitle: "यो शुभकामना फिडमा देखाउने?",
    confirmBody: "यो सबैले फिडमा देख्नेछन्। तपाईँले जुनसुकै बेला फिर्ता परिवर्तन गर्न सक्नुहुन्छ।",
    confirmAction: "हो, सार्वजनिक बनाउनुहोस्",
    cancelAction: "निजी नै राख्नुहोस्",
  },
  notAvailable: {
    title: "यो शुभकामना उपलब्ध छैन",
    body: "यो निजी हुन सक्छ, वा लिङ्कले काम गर्न छोडेको हुन सक्छ।",
    cta: "आफ्नै शुभकामना बनाउनुहोस्",
    feedCta: "सामुदायिक शुभकामनाहरू हेर्नुहोस्",
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeDeep<T>(base: T, override: unknown): T {
  if (override === undefined) return base;
  if (Array.isArray(base) || Array.isArray(override)) {
    return (Array.isArray(override) ? override : base) as T;
  }
  if (isPlainObject(base) && isPlainObject(override)) {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [key, value] of Object.entries(override)) {
      out[key] = mergeDeep(out[key], value);
    }
    return out as T;
  }
  return override as T;
}

export function getCopy(lang: Lang): typeof copy {
  if (lang === "en") return copy;
  return mergeDeep(copy, copyNe);
}
