const TASHKEEL = /[ً-ْٰـ]/g;

export function toWesternDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizeLetters(s: string): string {
  return toWesternDigits(s)
    .replace(TASHKEEL, "")
    .replace(/[،؛؟«»]/g, " ")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^؀-ۿ0-9a-zA-Z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function nameTokens(name: string): string[] {
  let s = normalizeLetters(name);
  s = s.replace(/(^|\s)(عبد|ابو|ابن|بن|ام)\s+(?=\S)/g, "$1$2");
  return s
    .split(" ")
    .filter(Boolean)
    .map((t) => (t.length > 4 && t.startsWith("ال") ? t.slice(2) : t));
}

export function normalizeName(name: string): string {
  return nameTokens(name).join(" ");
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  if (!max) return 1;
  return 1 - levenshtein(a, b) / max;
}
