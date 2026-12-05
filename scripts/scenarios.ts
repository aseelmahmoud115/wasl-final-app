import { extractWithRules } from "../lib/extract-rules.ts";
import { validateReport } from "../lib/validate.ts";
import { findMatches } from "../lib/match.ts";
import { SEED_PEOPLE } from "../data/people.ts";

const today = new Date("2026-11-26");
const scenarios = [
  ["عادي", "ابني محمّد أحمد أبو سالم، عمره 17 سنة، آخر مرة شفناه بخانيونس يوم 3 نوفمبر"],
  ["حدّي", "بدور على عبد الله يوسف، تقريبًا 9 سنين"],
  ["فشل", "ساعدونا الله يخليكم"],
  ["إضافي", "بنتي مريم سعيد عمرها ٦ سنين ضاعت بالنصيرات امبارح"],
  ["إضافي", "اخوي محمود احمد سالم عمره 44 من غزة"],
];

for (const [type, text] of scenarios) {
  const report = extractWithRules(text, today);
  const errors = validateReport(report, today);
  const matches = Object.keys(errors).length ? [] : findMatches(report, SEED_PEOPLE);
  console.log(`\n[${type}] ${text}`);
  console.log("  استخراج:", JSON.stringify(report));
  console.log("  أخطاء:", JSON.stringify(errors));
  matches.forEach((m) => console.log(`  ← ${m.person.name} (${m.person.age}) ${m.score}%`));
}
