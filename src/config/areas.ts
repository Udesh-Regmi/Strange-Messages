/**
 * Coarse areas for Vibe Cards and nearby features (Phase 9).
 * Users pick from this list — exact coordinates are never stored or sent.
 */
export type AreaOption = { id: string; label: string; city: string };

export const areaCities = [
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Pokhara",
  "Butwal",
  "Chitwan",
  "Dharan",
  "Biratnagar",
  "Birgunj",
  "Nepalgunj",
  "Campus / hostel",
  "Elsewhere in Nepal",
] as const;

function makeAreas(city: string, names: string[]): AreaOption[] {
  return names.map((label) => ({
    id: `${city}-${label}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    label: `${label}, ${city}`,
    city,
  }));
}

export const areas: AreaOption[] = [
  ...makeAreas("Kathmandu", ["Thamel", "Baneshwor", "Kalanki", "Balaju", "Boudha", "Koteshwor", "Gongabu", "Sukedhara"]),
  ...makeAreas("Lalitpur", ["Patan", "Jawalakhel", "Pulchowk", "Imadol", "Bungamati"]),
  ...makeAreas("Bhaktapur", ["Madhyapur", "Suryabinayak", "Bode"]),
  ...makeAreas("Pokhara", ["Lakeside", "Mahendrapool", "Prithvichowk", "Hemja"]),
  ...makeAreas("Butwal", ["Milanchowk", "Jitpur", "Kalika"]),
  ...makeAreas("Chitwan", ["Bharatpur", "Narayangarh", "Rampur"]),
  ...makeAreas("Dharan", ["Chatta Chowk", "Bhanuchowk"]),
  ...makeAreas("Biratnagar", ["Traffic Chowk", "Rani"]),
  ...makeAreas("Birgunj", ["Adarshnagar", "Ghantaghar"]),
  ...makeAreas("Nepalgunj", ["Dhamboji", "Surkhet Road"]),
  ...makeAreas("Campus / hostel", ["TU Kirtipur", "IOE Pulchowk", "Patan Campus", "Other campus"]),
  ...makeAreas("Elsewhere in Nepal", ["My city is not listed"]),
];

export function areaById(id?: string | null): AreaOption | undefined {
  return areas.find((a) => a.id === id);
}
