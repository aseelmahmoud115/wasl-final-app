import type { Report } from "./types.ts";
import { normalizeLetters, toWesternDigits } from "./normalize.ts";
import { findRegion } from "./regions.ts";

const MONTHS: Record<string, number> = {
  يناير: 1, فبراير: 2, مارس: 3, ابريل: 4, مايو: 5, يونيو: 6,
  يوليو: 7, اغسطس: 8, سبتمبر: 9, اكتوبر: 10, نوفمبر: 11, ديسمبر: 12,
  "كانون الثاني": 1, شباط: 2, اذار: 3, نيسان: 4, ايار: 5, حزيران: 6,
  تموز: 7, اب: 8, ايلول: 9, "تشرين الاول": 10, "تشرين الثاني": 11, "كانون الاول": 12,
};

const RAW_TRIGGERS = [
  "ابني", "ابنتي", "بنتي", "ولدي", "اخوي", "اخي", "اختي", "ابوي", "ابي", "امي",
  "زوجي", "زوجتي", "جدي", "جدتي", "عمي", "خالي", "حفيدي", "اسمه", "اسمها",
  "بدور على", "بندور على", "ندور على", "بنبحث عن", "نبحث عن", "ابحث عن", "المفقود", "المفقوده",
  "مين شاف", "حد شاف", "مين بيعرف", "مين يعرف", "حد بيعرف", "حد يعرف",
];

const SKIP_BEFORE_NAME = new Set(([
  "ابني", "ابنتي", "بنتي", "ولدي", "اخوي", "اخي", "اختي", "ابوي", "امي", "زوجي", "زوجتي",
  "جدي", "جدتي", "عمي", "خالي", "حفيدي", "الصغير", "الصغيره", "الكبير", "الكبيره", "الطفل",
  "الطفله", "الشاب", "الصبيه", "البنت", "الولد", "الحاج", "الحجه", "المسن", "المسنه", "اسمه", "اسمها",
] as string[]).map(normalizeLetters));
const NAME_TRIGGERS = RAW_TRIGGERS.map(normalizeLetters);

const STOP_WORDS = new Set(([
  "عمره", "عمرها", "تقريبا", "حوالي", "اخر", "مره", "شفناه", "شفناها", "شفته", "شفتها",
  "كان", "كانت", "من", "في", "على", "عن", "يوم", "امبارح", "مبارح", "لابس", "لابسه", "طوله",
  "ساكن", "ساكنه", "مفقود", "مفقوده", "فقدناه", "فقدناها", "ضاع", "ضايع", "سنه", "سنين", "سنوات",
  "و", "يا", "يخليكم", "ساعدونا", "مين", "حد", "اي", "شاف", "بعرف", "يعرف",
  "ما", "مش", "مو", "لا", "وين", "راح", "طلع", "طلعت",
] as string[]).map(normalizeLetters));

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function extractName(text: string): string | null {
  const norm = normalizeLetters(text);
  const triggers = [...NAME_TRIGGERS].sort((a, b) => b.length - a.length);
  for (const trig of triggers) {
    const idx = (" " + norm + " ").indexOf(" " + trig + " ");
    if (idx === -1) continue;
    const after = norm.slice(idx + trig.length).trim().split(" ");
    while (after.length && SKIP_BEFORE_NAME.has(after[0])) after.shift();
    const parts: string[] = [];
    for (let k = 0; k < after.length; k++) {
      const w = after[k];
      if (!w || /\d/.test(w) || STOP_WORDS.has(w) || /^[بلف]?(?:عمره|عمرها)$/.test(w)) break;
      if (w === "عمر" && /^(\d|تقريبا|حوالي)/.test(after[k + 1] ?? "")) break;
      if (findRegion(w) && parts.length >= 2) break;
      parts.push(w);
      if (parts.length === 5) break;
    }
    if (parts.length >= 1) return recoverOriginal(text, parts) ?? parts.join(" ");
  }
  return null;
}

function recoverOriginal(text: string, parts: string[]): string | null {
  const words = text.replace(/[،,.!؟?«»"]/g, " ").split(/\s+/).filter(Boolean);
  for (let i = 0; i <= words.length - parts.length; i++) {
    const slice = words.slice(i, i + parts.length);
    if (slice.every((w, j) => normalizeLetters(w) === parts[j])) return slice.join(" ");
  }
  return null;
}

export function extractAge(text: string): number | null {
  const t = normalizeLetters(text);
  const patterns = [
    /عمر(?:ه|ها)?\s*(?:تقريبا\s*|حوالي\s*)?(\d{1,3})/,
    /(\d{1,3})\s*(?:سنه|سنين|سنوات|عام|عاما)/,
  ];
  for (const p of patterns) {
    const m = t.match(p);
    if (m) return Number(m[1]);
  }
  return null;
}

export function extractDate(text: string, today = new Date()): string | null {
  const t = normalizeLetters(toWesternDigits(text));
  const iso = t.match(/(20\d{2})\s(\d{1,2})\s(\d{1,2})/) || text.match(/(20\d{2})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${pad(+iso[2])}-${pad(+iso[3])}`;

  const slash = toWesternDigits(text).match(/(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?/);
  if (slash) {
    const y = slash[3] ? +slash[3] : today.getFullYear();
    return fixFuture(y, +slash[2], +slash[1], today);
  }

  const names = Object.keys(MONTHS).sort((a, b) => b.length - a.length);
  for (const name of names) {
    const m = t.match(new RegExp(`(\\d{1,2})\\s*(?:من\\s*)?(?:شهر\\s*)?${name}(?:\\s*(20\\d{2}))?`));
    if (m) {
      const y = m[2] ? +m[2] : today.getFullYear();
      return fixFuture(y, MONTHS[name], +m[1], today);
    }
  }

  if (/(امبارح|مبارح|امس)/.test(t)) return iso8601(addDays(today, -1));
  if (/(اليوم|الصبح)/.test(t)) return iso8601(today);
  return null;
}

function addDays(d: Date, n: number) {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

function iso8601(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fixFuture(y: number, m: number, d: number, today: Date) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  let date = new Date(y, m - 1, d);
  if (date > today) date = new Date(y - 1, m - 1, d);
  return iso8601(date);
}

export function extractWithRules(text: string, today = new Date()): Report {
  return {
    name: extractName(text),
    age: extractAge(text),
    region: findRegion(text),
    last_seen: extractDate(text, today),
  };
}
