import type { Report } from "./types.ts";
import { normalizeLetters } from "./normalize.ts";

export type FieldErrors = Partial<Record<keyof Report, string>>;

export function validateReport(r: Report, today = new Date()): FieldErrors {
  const errors: FieldErrors = {};

  const nameParts = r.name ? normalizeLetters(r.name).split(" ").filter(Boolean) : [];
  if (!r.name || !r.name.trim()) errors.name = "الاسم إلزامي.";
  else if (nameParts.length < 2) errors.name = "اكتب الاسم من جزأين على الأقل (الاسم واسم الأب).";
  else if (r.name.length > 80) errors.name = "الاسم أطول من المسموح.";

  if (r.age === null || r.age === undefined || Number.isNaN(r.age)) errors.age = "العمر مطلوب، ويكفي عمر تقريبي.";
  else if (!Number.isInteger(r.age) || r.age < 0 || r.age > 100) errors.age = "العمر رقم بين 0 و100.";

  if (r.last_seen) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.last_seen) || Number.isNaN(Date.parse(r.last_seen))) {
      errors.last_seen = "صيغة التاريخ غير صحيحة.";
    } else if (new Date(r.last_seen) > today) {
      errors.last_seen = "التاريخ لا يمكن أن يكون بعد اليوم.";
    }
  }

  return errors;
}

export function isValid(errors: FieldErrors) {
  return Object.keys(errors).length === 0;
}
