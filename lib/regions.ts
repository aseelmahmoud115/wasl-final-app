import { normalizeLetters } from "./normalize.ts";

export const REGIONS: { name: string; aliases: string[] }[] = [
  { name: "جباليا", aliases: ["جباليا", "مخيم جباليا"] },
  { name: "بيت لاهيا", aliases: ["بيت لاهيا", "بيت لاهية"] },
  { name: "بيت حانون", aliases: ["بيت حانون"] },
  { name: "غزة", aliases: ["غزة", "مدينة غزة", "غزه"] },
  { name: "الشجاعية", aliases: ["الشجاعية", "الشجاعيه", "شجاعية"] },
  { name: "النصيرات", aliases: ["النصيرات", "نصيرات"] },
  { name: "البريج", aliases: ["البريج", "بريج"] },
  { name: "المغازي", aliases: ["المغازي", "مغازي"] },
  { name: "الزوايدة", aliases: ["الزوايدة", "الزوايده"] },
  { name: "دير البلح", aliases: ["دير البلح", "الدير"] },
  { name: "خانيونس", aliases: ["خانيونس", "خان يونس", "خانيونس"] },
  { name: "المواصي", aliases: ["المواصي", "مواصي"] },
  { name: "رفح", aliases: ["رفح"] },
];

export const REGION_NAMES = REGIONS.map((r) => r.name);

export function findRegion(text: string): string | null {
  const t = " " + normalizeLetters(text) + " ";
  const candidates = REGIONS.flatMap((r) =>
    r.aliases.map((a) => ({ region: r.name, alias: normalizeLetters(a) })),
  ).sort((a, b) => b.alias.length - a.alias.length);
  for (const c of candidates) {
    const re = new RegExp(`(?:^|\\s)(?:ب|في |من |ل|ف)?${c.alias}(?=\\s|$)`);
    if (re.test(t)) return c.region;
  }
  return null;
}

export function sameRegion(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  return normalizeLetters(a) === normalizeLetters(b);
}
