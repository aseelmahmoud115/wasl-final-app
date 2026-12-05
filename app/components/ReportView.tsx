"use client";
import { useState } from "react";
import type { ExtractResponse, ExtractSource, FoundPerson, Match, Report } from "@/lib/types.ts";
import { extractWithRules } from "@/lib/extract-rules.ts";
import { validateReport, isValid, type FieldErrors } from "@/lib/validate.ts";
import { normalizeName } from "@/lib/normalize.ts";
import { findMatches, STRONG_MATCH } from "@/lib/match.ts";
import { REGION_NAMES } from "@/lib/regions.ts";
import { loadReports, saveReports, uid } from "@/lib/storage.ts";
import { ScoreRing, formatDate, ageLabel } from "./ui.tsx";

type Mode = "text" | "form";
type StepState = "idle" | "active" | "done" | "error" | "skipped";
type StepKey = "extract" | "validate" | "normalize" | "match";

const STEPS: { key: StepKey; label: string }[] = [
  { key: "extract", label: "استخراج البيانات" },
  { key: "validate", label: "التحقق" },
  { key: "normalize", label: "توحيد الاسم" },
  { key: "match", label: "المطابقة" },
];

const SCENARIOS = [
  { label: "سيناريو عادي", text: "ابني محمّد أحمد أبو سالم، عمره 17 سنة، آخر مرة شفناه بخانيونس يوم 3 نوفمبر" },
  { label: "سيناريو حدّي", text: "بدور على عبد الله يوسف، تقريبًا 9 سنين" },
  { label: "سيناريو فشل", text: "ساعدونا الله يخليكم" },
];

const EMPTY: Report = { name: null, age: null, region: null, last_seen: null };
const IDLE: Record<StepKey, StepState> = { extract: "idle", validate: "idle", normalize: "idle", match: "idle" };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ReportView({
  people,
  onToast,
}: {
  people: FoundPerson[];
  onToast: (m: string) => void;
}) {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [report, setReport] = useState<Report>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [steps, setSteps] = useState(IDLE);
  const [source, setSource] = useState<ExtractSource | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [showFields, setShowFields] = useState(false);

  const setStep = (k: StepKey, s: StepState) => setSteps((prev) => ({ ...prev, [k]: s }));

  async function runFromValidation(r: Report) {
    setStep("validate", "active");
    await wait(250);
    const errs = validateReport(r);
    setErrors(errs);
    if (!isValid(errs)) {
      setStep("validate", "error");
      setShowFields(true);
      setMatches(null);
      return;
    }
    setStep("validate", "done");
    setStep("normalize", "active");
    await wait(250);
    setStep("normalize", "done");
    setStep("match", "active");
    await wait(300);
    const found = findMatches(r, people);
    setMatches(found);
    setStep("match", "done");

    const saved = loadReports();
    saveReports([{ ...r, id: uid(), createdAt: new Date().toISOString() }, ...saved].slice(0, 50));
    if (found[0] && found[0].score >= STRONG_MATCH) {
      onToast("وُجد تطابق قوي، وأرسلنا إشعارًا إلى العائلة (محاكاة).");
    }
  }

  async function onSearchText() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setMatches(null);
    setErrors({});
    setAiError(null);
    setSteps({ ...IDLE, extract: "active" });
    let r: Report;
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as ExtractResponse;
      r = data.report;
      setSource(data.source);
      if (data.aiError) setAiError(data.aiError);
    } catch {
      r = extractWithRules(text);
      setSource("rules");
    }
    setReport(r);
    setShowFields(true);
    setStep("extract", "done");
    await runFromValidation(r);
    setBusy(false);
  }

  async function onSearchFields() {
    if (busy) return;
    setBusy(true);
    setSteps({ ...IDLE, extract: mode === "form" ? "skipped" : "done" });
    await runFromValidation(report);
    setBusy(false);
  }

  function switchMode(m: Mode) {
    setMode(m);
    setSteps(IDLE);
    setMatches(null);
    setErrors({});
    if (m === "form") {
      setShowFields(true);
      setSource(null);
    } else {
      setShowFields(false);
      setReport(EMPTY);
    }
  }

  function update<K extends keyof Report>(k: K, v: Report[K]) {
    setReport((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  }

  const failed = steps.validate === "error";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid">
      <section className="card input-card" aria-labelledby="report-title">
        <div className="card-head">
          <h2 id="report-title">بلاغ عن مفقود</h2>
          <div className="segmented" role="tablist">
            <button role="tab" aria-selected={mode === "text"} onClick={() => switchMode("text")}>
              اكتب بالعامية
            </button>
            <button role="tab" aria-selected={mode === "form"} onClick={() => switchMode("form")}>
              نموذج يدوي
            </button>
          </div>
        </div>

        {mode === "text" && (
          <>
            <label className="sr-only" htmlFor="report-text">نص البلاغ</label>
            <textarea
              id="report-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="اكتب كما تتكلم: اسم المفقود، عمره، وين شفتوه آخر مرة ومتى…"
              rows={4}
              maxLength={1000}
            />
            <div className="chips">
              <span>جرّب:</span>
              {SCENARIOS.map((s) => (
                <button key={s.label} className="chip" onClick={() => setText(s.text)} type="button">
                  {s.label}
                </button>
              ))}
            </div>
            <button className="btn primary block" onClick={onSearchText} disabled={busy || !text.trim()}>
              {busy ? "جارٍ البحث…" : "ابحث عن تطابق"}
            </button>
          </>
        )}

        {steps.extract !== "idle" || mode === "form" ? (
          <ol className="pipeline" aria-label="مراحل المعالجة">
            {STEPS.map((s, i) => (
              <li key={s.key} className={`step ${steps[s.key]}`}>
                <span className="dot">{steps[s.key] === "done" ? "✓" : steps[s.key] === "error" ? "!" : i + 1}</span>
                <span className="label">{s.label}</span>
              </li>
            ))}
          </ol>
        ) : null}

        {showFields && (
          <div className={`fields ${failed ? "has-error" : ""}`}>
            {mode === "text" && source && (
              <div className="fields-head">
                <h3>البيانات المستخرجة</h3>
                <span className={`badge ${source}`}>
                  {source === "ai" ? "استخرجها الذكاء الاصطناعي" : "استخراج بالقواعد الثابتة"}
                </span>
              </div>
            )}
            {failed && (
              <p className="alert">
                لم نتمكن من استخراج كل البيانات المطلوبة. أكمل الحقول المميزة ثم اضغط «أكمل البحث».
              </p>
            )}
            {aiError && <p className="hint">تعذّر الوصول للذكاء الاصطناعي، فاستخدمنا القواعد الثابتة.</p>}

            <div className="field-grid">
              <label className={`field wide ${errors.name ? "invalid" : ""}`}>
                <span>اسم المفقود</span>
                <input
                  value={report.name ?? ""}
                  onChange={(e) => update("name", e.target.value || null)}
                  placeholder="مثال: محمّد أحمد أبو سالم"
                />
                {errors.name && <em>{errors.name}</em>}
              </label>
              <label className={`field ${errors.age ? "invalid" : ""}`}>
                <span>العمر</span>
                <input
                  inputMode="numeric"
                  value={report.age ?? ""}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^\d]/g, "");
                    update("age", v === "" ? null : Number(v));
                  }}
                  placeholder="17"
                />
                {errors.age && <em>{errors.age}</em>}
              </label>
              <label className="field">
                <span>آخر منطقة</span>
                <select value={report.region ?? ""} onChange={(e) => update("region", e.target.value || null)}>
                  <option value="">غير معروفة</option>
                  {REGION_NAMES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label className={`field ${errors.last_seen ? "invalid" : ""}`}>
                <span>تاريخ آخر ظهور</span>
                <input
                  type="date"
                  max={today}
                  value={report.last_seen ?? ""}
                  onChange={(e) => update("last_seen", e.target.value || null)}
                />
                {errors.last_seen && <em>{errors.last_seen}</em>}
              </label>
            </div>

            {(mode === "form" || failed) && (
              <button className="btn primary block" onClick={onSearchFields} disabled={busy}>
                {mode === "form" ? "ابحث عن تطابق" : "أكمل البحث"}
              </button>
            )}
          </div>
        )}
      </section>

      <section className="card results-card" aria-live="polite" aria-labelledby="results-title">
        <div className="card-head">
          <h2 id="results-title">نتائج المطابقة</h2>
          {matches && <span className="muted">{matches.length} نتيجة</span>}
        </div>

        {steps.normalize === "done" && report.name && (
          <div className="normalized">
            <span>الاسم كما كُتب</span>
            <strong>{report.name}</strong>
            <span>بعد التوحيد</span>
            <strong className="mono">{normalizeName(report.name)}</strong>
          </div>
        )}

        {matches === null && (
          <div className="empty">
            <svg viewBox="0 0 120 80" aria-hidden="true">
              <circle cx="48" cy="40" r="22" />
              <circle cx="72" cy="40" r="22" />
            </svg>
            <p>اكتب البلاغ وسنقارنه مع {people.length} شخصًا مسجّلين في مراكز الإيواء والمستشفيات.</p>
          </div>
        )}

        {matches && matches.length === 0 && (
          <div className="empty">
            <p>
              <strong>لا يوجد تطابق الآن.</strong>
              <br />
              حفظنا بلاغك، وسنخبرك فور تسجيل شخص مطابق في أي مركز.
            </p>
          </div>
        )}

        {matches && matches.length > 0 && (
          <ul className="matches">
            {matches.map((m, i) => (
              <li key={m.person.id} className={`match ${i === 0 && m.score >= STRONG_MATCH ? "top" : ""}`}>
                <ScoreRing score={m.score} />
                <div className="match-body">
                  <div className="match-title">
                    <h3>{m.person.name}</h3>
                    {m.score >= STRONG_MATCH && <span className="badge strong">تطابق قوي</span>}
                  </div>
                  <p className="meta">
                    {m.person.gender} · {ageLabel(m.person.age)} · {m.person.center}
                  </p>
                  <p className="meta">
                    سُجّل في {formatDate(m.person.registeredAt)} · منطقة {m.person.region}
                  </p>
                  <div className="reasons">
                    <span>تشابه الاسم {Math.round(m.nameScore * 100)}%</span>
                    {m.ageDiff != null && (
                      <span>{m.ageDiff === 0 ? "العمر مطابق" : `فرق العمر ${m.ageDiff} ${m.ageDiff === 1 ? "سنة" : "سنوات"}`}</span>
                    )}
                    {m.sameRegion && <span>نفس المنطقة</span>}
                  </div>
                  <button
                    className="btn ghost"
                    onClick={() =>
                      onToast(`أرسلنا طلب تواصل إلى «${m.person.center}». رقم هاتفك لا يظهر لأي أحد.`)
                    }
                  >
                    طلب تواصل عبر المنصة
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
