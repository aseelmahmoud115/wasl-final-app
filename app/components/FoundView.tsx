"use client";
import { useState } from "react";
import type { FoundPerson } from "@/lib/types.ts";
import { REGION_NAMES } from "@/lib/regions.ts";
import { normalizeLetters } from "@/lib/normalize.ts";
import { findMatches, STRONG_MATCH } from "@/lib/match.ts";
import { loadReports, uid } from "@/lib/storage.ts";
import { formatDate, ageLabel } from "./ui.tsx";

function displayName(p: FoundPerson) {
  if (p.age >= 18) return p.name;
  const [first, ...rest] = p.name.split(" ");
  return [first, ...rest.map((w) => w.replace(/^ال/, "")[0] + ".")].join(" ");
}

type Draft = { name: string; age: string; gender: "ذكر" | "أنثى"; region: string; center: string };
const EMPTY: Draft = { name: "", age: "", gender: "ذكر", region: "", center: "" };

export default function FoundView({
  people,
  onAdd,
  onToast,
}: {
  people: FoundPerson[];
  onAdd: (p: FoundPerson) => void;
  onToast: (m: string) => void;
}) {
  const [d, setD] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [query, setQuery] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof errors = {};
    if (normalizeLetters(d.name).split(" ").filter(Boolean).length < 2) errs.name = "الاسم من جزأين على الأقل.";
    const age = Number(d.age);
    if (d.age === "" || !Number.isInteger(age) || age < 0 || age > 100) errs.age = "العمر رقم بين 0 و100.";
    if (!d.region) errs.region = "اختر المنطقة.";
    if (d.center.trim().length < 3) errs.center = "اكتب اسم المركز أو المستشفى.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const person: FoundPerson = {
      id: uid(),
      name: d.name.trim(),
      age,
      gender: d.gender,
      region: d.region,
      center: d.center.trim(),
      registeredAt: new Date().toISOString().slice(0, 10),
      addedByUser: true,
    };
    onAdd(person);
    setD(EMPTY);

    const hit = loadReports()
      .map((r) => ({ r, m: findMatches(r, [person])[0] }))
      .filter((x) => x.m)
      .sort((a, b) => b.m.score - a.m.score)[0];
    if (hit && hit.m.score >= STRONG_MATCH) {
      onToast(`تم التسجيل. يطابق بلاغًا محفوظًا عن «${hit.r.name}» بنسبة ${hit.m.score}%، وأرسلنا إشعارًا للعائلة (محاكاة).`);
    } else {
      onToast("تم تسجيل الشخص، وسيظهر في نتائج البحث فورًا.");
    }
  }

  const q = normalizeLetters(query);
  const list = q ? people.filter((p) => normalizeLetters(p.center + " " + p.region).includes(q)) : people;

  return (
    <div className="grid">
      <section className="card" aria-labelledby="found-title">
        <div className="card-head">
          <h2 id="found-title">سجّل شخصًا وصل إليكم</h2>
        </div>
        <p className="muted small">للمتطوعين في مراكز الإيواء وموظفي المستشفيات. يُقارن كل تسجيل بالبلاغات المحفوظة تلقائيًا.</p>
        <form className="field-grid" onSubmit={submit} noValidate>
          <label className={`field wide ${errors.name ? "invalid" : ""}`}>
            <span>الاسم كما ذكره الشخص أو مرافقه</span>
            <input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="مثال: عبدالله يوسف النجار" />
            {errors.name && <em>{errors.name}</em>}
          </label>
          <label className={`field ${errors.age ? "invalid" : ""}`}>
            <span>العمر</span>
            <input inputMode="numeric" value={d.age} onChange={(e) => setD({ ...d, age: e.target.value.replace(/[^\d]/g, "") })} />
            {errors.age && <em>{errors.age}</em>}
          </label>
          <label className="field">
            <span>الجنس</span>
            <select value={d.gender} onChange={(e) => setD({ ...d, gender: e.target.value as Draft["gender"] })}>
              <option>ذكر</option>
              <option>أنثى</option>
            </select>
          </label>
          <label className={`field ${errors.region ? "invalid" : ""}`}>
            <span>المنطقة</span>
            <select value={d.region} onChange={(e) => setD({ ...d, region: e.target.value })}>
              <option value="">اختر…</option>
              {REGION_NAMES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            {errors.region && <em>{errors.region}</em>}
          </label>
          <label className={`field ${errors.center ? "invalid" : ""}`}>
            <span>المركز أو المستشفى</span>
            <input value={d.center} onChange={(e) => setD({ ...d, center: e.target.value })} placeholder="مركز إيواء…" />
            {errors.center && <em>{errors.center}</em>}
          </label>
          <button className="btn primary block wide" type="submit">سجّل الشخص</button>
        </form>
      </section>

      <section className="card" aria-labelledby="registry-title">
        <div className="card-head">
          <h2 id="registry-title">المسجّلون حاليًا</h2>
          <span className="muted">{people.length} شخصًا</span>
        </div>
        <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="فلترة بالمركز أو المنطقة" />
        <p className="hint">أسماء من هم دون 18 عامًا تظهر مختصرة، وتظهر كاملة فقط عند وجود تطابق مع بلاغ.</p>
        <ul className="registry">
          {list.map((p) => (
            <li key={p.id}>
              <div>
                <strong>{displayName(p)}</strong>
                {p.addedByUser && <span className="badge new">جديد</span>}
                <p className="meta">{p.gender} · {ageLabel(p.age)} · {p.center}</p>
              </div>
              <span className="date">{formatDate(p.registeredAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
