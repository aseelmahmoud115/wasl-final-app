import { extractWithRules } from "../lib/extract-rules.ts";
import { normalizeName } from "../lib/normalize.ts";
import type { Report } from "../lib/types.ts";
const today = new Date("2026-11-27T12:00:00");
const CASES: [string, Report][] = [
  ["زوجتي نسرين عادل البطش عمرها 28 سنة آخر مرة بجباليا يوم 10 نوفمبر", { name: "نسرين عادل البطش", age: 28, region: "جباليا", last_seen: "2026-11-10" }],
  ["حد شاف الشاب كريم سامي عودة؟ عمره 19 من بيت حانون", { name: "كريم سامي عودة", age: 19, region: "بيت حانون", last_seen: null }],
  ["ابوي الحاج عبد الرحيم مصطفى، عمره 75 سنة، ضاع بالبريج امبارح", { name: "عبد الرحيم مصطفى", age: 75, region: "البريج", last_seen: "2026-11-26" }],
  ["بندور على أختي سارة محمد أبو ريالة، 20 سنة", { name: "سارة محمد أبو ريالة", age: 20, region: null, last_seen: null }],
  ["المفقود طارق زياد حمدان عمره تقريبا 33 من رفح", { name: "طارق زياد حمدان", age: 33, region: "رفح", last_seen: null }],
  ["بنتي الصغيرة جود عمرها سنتين ونص بالمواصي", { name: "جود", age: 2, region: "المواصي", last_seen: null }],
  ["ابني يحيى وليد الكفارنة 14 سنة آخر مرة شفناه بمدرسة في دير البلح يوم 18/11", { name: "يحيى وليد الكفارنة", age: 14, region: "دير البلح", last_seen: "2026-11-18" }],
  ["جدتي فاطمة عبد ربه عمرها 80 كانت بالنصيرات", { name: "فاطمة عبد ربه", age: 80, region: "النصيرات", last_seen: null }],
  ["مين بيعرف وين عمر خليل الأغا؟ عمره 26", { name: "عمر خليل الأغا", age: 26, region: null, last_seen: null }],
  ["أخي محمد، عمره 17، خانيونس", { name: "محمد", age: 17, region: "خانيونس", last_seen: null }],
];
const same = (a: string | null, b: string | null) => (a === null && b === null) || (!!a && !!b && normalizeName(a) === normalizeName(b));
let ok = { name: 0, age: 0, region: 0, date: 0, all: 0 };
CASES.forEach(([t, e], i) => {
  const g = extractWithRules(t, today);
  const r = { name: same(g.name, e.name), age: g.age === e.age, region: g.region === e.region, date: g.last_seen === e.last_seen };
  (Object.keys(r) as (keyof typeof r)[]).forEach((k) => r[k] && ok[k]++);
  if (Object.values(r).every(Boolean)) ok.all++; else console.log(`#${i + 1} ${t}\n   خرج ${JSON.stringify(g)}`);
});
const n = CASES.length;
console.log(`بلاغات جديدة (${n}): الاسم ${ok.name}/${n}، العمر ${ok.age}/${n}، المنطقة ${ok.region}/${n}، التاريخ ${ok.date}/${n}، كامل ${ok.all}/${n}`);
