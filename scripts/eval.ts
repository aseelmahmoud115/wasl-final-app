import { extractWithRules } from "../lib/extract-rules.ts";
import { findMatches, STRONG_MATCH } from "../lib/match.ts";
import { normalizeName } from "../lib/normalize.ts";
import { SEED_PEOPLE } from "../data/people.ts";
import type { Report } from "../lib/types.ts";

const today = new Date("2026-11-27T12:00:00");
const verbose = process.argv.includes("-v");

const EXTRACT: [string, Report][] = [
  ["ابني محمّد أحمد أبو سالم، عمره 17 سنة، آخر مرة شفناه بخانيونس يوم 3 نوفمبر", { name: "محمّد أحمد أبو سالم", age: 17, region: "خانيونس", last_seen: "2026-11-03" }],
  ["بدور على عبد الله يوسف، تقريبًا 9 سنين", { name: "عبد الله يوسف", age: 9, region: null, last_seen: null }],
  ["ساعدونا الله يخليكم", { name: null, age: null, region: null, last_seen: null }],
  ["بنتي مريم سعيد عمرها ٦ سنين ضاعت بالنصيرات امبارح", { name: "مريم سعيد", age: 6, region: "النصيرات", last_seen: "2026-11-26" }],
  ["اخوي يوسف إبراهيم شاهين عمره 23 سنة شفناه بالمواصي يوم 20 نوفمبر", { name: "يوسف إبراهيم شاهين", age: 23, region: "المواصي", last_seen: "2026-11-20" }],
  ["أمي هدى محمود الشريف، 61 سنة، طلعت من دير البلح يوم 15/11 وما رجعت", { name: "هدى محمود الشريف", age: 61, region: "دير البلح", last_seen: "2026-11-15" }],
  ["زوجي خالد عمر الحلو عمره 30 فقدناه في الزوايدة", { name: "خالد عمر الحلو", age: 30, region: "الزوايدة", last_seen: null }],
  ["ابني الصغير عمر يوسف النجار عمره 11 سنة من رفح", { name: "عمر يوسف النجار", age: 11, region: "رفح", last_seen: null }],
  ["مين شاف سلمى عبدالرحمن قديح؟ عمرها 12 وكانت بالبريج", { name: "سلمى عبدالرحمن قديح", age: 12, region: "البريج", last_seen: null }],
  ["جدي أحمد محمد أبو سالم، عمره حوالي 52، آخر مرة كان بخان يونس", { name: "أحمد محمد أبو سالم", age: 52, region: "خانيونس", last_seen: null }],
  ["بنبحث عن الطفلة ليان طارق الأسطل عمرها 4 سنوات فقدت في رفح يوم 21 نوفمبر", { name: "ليان طارق الأسطل", age: 4, region: "رفح", last_seen: "2026-11-21" }],
  ["اسمه محمود احمد سالم عمره 45 من غزة", { name: "محمود احمد سالم", age: 45, region: "غزة", last_seen: null }],
  ["اختي فاطمة خليل حسن 34 سنة آخر مرة بمستشفى ناصر بخانيونس", { name: "فاطمة خليل حسن", age: 34, region: "خانيونس", last_seen: null }],
  ["ابني ما بعرف وين راح", { name: null, age: null, region: null, last_seen: null }],
  ["عمي سعيد العطار، عمره تقريبا 70 سنة، من النصيرات", { name: "سعيد العطار", age: 70, region: "النصيرات", last_seen: null }],
  ["ابنتي ريم 8 سنين", { name: "ريم", age: 8, region: null, last_seen: null }],
  ["بدور على اخوي رامي خليل عياد من جباليا", { name: "رامي خليل عياد", age: null, region: "جباليا", last_seen: null }],
  ["خالي إسماعيل حسن أبو شعبان عمره 40 فقدناه في بيت لاهيا يوم 1 نوفمبر", { name: "إسماعيل حسن أبو شعبان", age: 40, region: "بيت لاهيا", last_seen: "2026-11-01" }],
  ["ولدي أنس، 15 سنة، الشجاعية", { name: "أنس", age: 15, region: "الشجاعية", last_seen: null }],
  ["حفيدي آدم محمد قديح عمره ٣ سنين، آخر مرة شفناه بالمغازي يوم ٢٥ نوفمبر", { name: "آدم محمد قديح", age: 3, region: "المغازي", last_seen: "2026-11-25" }],
];

const MATCH: [string, number, string][] = [
  ["محمّد أحمد أبو سالم", 17, "p01"], ["محمد أحمد ابو سالم", 16, "p01"], ["مُحمد احمد", 17, "p01"],
  ["عبد الله يوسف", 9, "p02"], ["عبدالله يوسف نجار", 10, "p02"], ["عبد اللّه النجار", 9, "p02"],
  ["فاطمه خليل حسن", 34, "p03"], ["فاطمة خليل", 35, "p03"], ["فاطمة حسن", 34, "p03"],
  ["محمود أحمد سالم", 45, "p04"], ["محمود سالم", 44, "p04"],
  ["مريم سعيد", 6, "p05"], ["مريم العطار", 5, "p05"], ["مريم سعيد عطار", 6, "p05"],
  ["يوسف إبراهيم شاهين", 23, "p06"], ["يوسف شاهين", 24, "p06"], ["يوسف ابرهيم شاهين", 23, "p06"],
  ["هدي محمود الشريف", 61, "p07"], ["هدى الشريف", 60, "p07"], ["هدى محمود شريف", 63, "p07"],
  ["أحمد محمد أبو سالم", 52, "p08"], ["احمد ابوسالم", 50, "p08"],
  ["سلمى عبد الرحمن قديح", 12, "p09"], ["سلمي قديح", 12, "p09"],
  ["خالد عمر حلو", 30, "p10"], ["خالد الحلو", 31, "p10"],
  ["ليان طارق الاسطل", 4, "p11"], ["ليان الأسطل", 4, "p11"],
  ["عمر يوسف النجار", 11, "p12"], ["عمر النجار", 11, "p12"],
];

const NEGATIVE: [string, number][] = [
  ["سامي خليل عياد", 20], ["نور محمد العلي", 5], ["أحمد يوسف", 30],
  ["هدى خليل حسن", 34], ["رنا سعيد العطار", 6], ["عمر احمد سالم", 45],
];

const sameName = (a: string | null, b: string | null) =>
  (a === null && b === null) || (!!a && !!b && normalizeName(a) === normalizeName(b));

let ok = { name: 0, age: 0, region: 0, date: 0, all: 0 };
const fails: string[] = [];
EXTRACT.forEach(([text, exp], i) => {
  const got = extractWithRules(text, today);
  const r = {
    name: sameName(got.name, exp.name),
    age: got.age === exp.age,
    region: got.region === exp.region,
    date: got.last_seen === exp.last_seen,
  };
  (Object.keys(r) as (keyof typeof r)[]).forEach((k) => r[k] && ok[k]++);
  if (Object.values(r).every(Boolean)) ok.all++;
  else fails.push(`#${i + 1} ${text}\n    توقعنا ${JSON.stringify(exp)}\n    خرج    ${JSON.stringify(got)}`);
});

let correct = 0;
const matchFails: string[] = [];
MATCH.forEach(([name, age, id]) => {
  const top = findMatches({ name, age, region: null, last_seen: null }, SEED_PEOPLE)[0];
  if (top && top.person.id === id) correct++;
  else matchFails.push(`${name} (${age}) → ${top ? `${top.person.name} ${top.score}%` : "لا نتيجة"}، المتوقع ${id}`);
});

let falseStrong = 0;
const negLines: string[] = [];
NEGATIVE.forEach(([name, age]) => {
  const top = findMatches({ name, age, region: null, last_seen: null }, SEED_PEOPLE)[0];
  if (top && top.score >= STRONG_MATCH) falseStrong++;
  negLines.push(`${name} (${age}) → ${top ? `${top.person.name} ${top.score}%` : "لا نتيجة"}`);
});

const n = EXTRACT.length;
console.log(`الاستخراج (${n} بلاغًا): الاسم ${ok.name}/${n}، العمر ${ok.age}/${n}، المنطقة ${ok.region}/${n}، التاريخ ${ok.date}/${n}، كامل ${ok.all}/${n}`);
console.log(`المطابقة: الشخص الصحيح أولًا في ${correct}/${MATCH.length}`);
console.log(`تطابق قوي خاطئ لأسماء غير موجودة: ${falseStrong}/${NEGATIVE.length}`);
if (verbose) {
  console.log("\nإخفاقات الاستخراج:\n  " + fails.join("\n  "));
  console.log("\nإخفاقات المطابقة:\n  " + matchFails.join("\n  "));
  console.log("\nالأسماء غير الموجودة:\n  " + negLines.join("\n  "));
}
