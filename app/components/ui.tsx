"use client";
import { useEffect } from "react";

export function Logo() {
  return (
    <div className="logo">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="25" cy="32" r="12" fill="none" stroke="var(--accent)" strokeWidth="5" />
        <circle cx="39" cy="32" r="12" fill="none" stroke="currentColor" strokeWidth="5" />
      </svg>
      <div>
        <strong>وَصْل</strong>
        <span>Wasl</span>
      </div>
    </div>
  );
}

export function Toast({ message, onClose }: { message: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 4200);
    return () => clearTimeout(t);
  }, [message, onClose]);
  if (!message) return null;
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}

export function ScoreRing({ score }: { score: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const tone = score >= 80 ? "strong" : "medium";
  return (
    <div className={`ring ${tone}`} aria-label={`نسبة التطابق ${score}%`}>
      <svg viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} className="ring-bg" />
        <circle
          cx="28"
          cy="28"
          r={r}
          className="ring-fg"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
        />
      </svg>
      <span>{score}%</span>
    </div>
  );
}

export function formatDate(iso: string | null) {
  if (!iso) return "غير محدد";
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
}

export function ageLabel(n: number) {
  if (n === 0) return "أقل من عام";
  if (n === 1) return "عام واحد";
  if (n === 2) return "عامان";
  if (n <= 10) return `${n} أعوام`;
  return `${n} عامًا`;
}
