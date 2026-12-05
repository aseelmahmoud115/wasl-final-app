"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FoundPerson } from "@/lib/types.ts";
import { SEED_PEOPLE } from "@/data/people.ts";
import { loadFound, saveFound } from "@/lib/storage.ts";
import { Logo, Toast } from "./components/ui.tsx";
import ReportView from "./components/ReportView.tsx";
import FoundView from "./components/FoundView.tsx";

type View = "report" | "found";

export default function Home() {
  const [view, setView] = useState<View>("report");
  const [added, setAdded] = useState<FoundPerson[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setAdded(loadFound()), []);

  const people = useMemo(() => [...added, ...SEED_PEOPLE], [added]);
  const centers = useMemo(() => new Set(people.map((p) => p.center)).size, [people]);
  const closeToast = useCallback(() => setToast(null), []);

  function addPerson(p: FoundPerson) {
    const next = [p, ...added];
    setAdded(next);
    saveFound(next);
  }

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <Logo />
          <nav className="tabs" aria-label="الأقسام">
            <button aria-current={view === "report"} onClick={() => setView("report")}>أبحث عن مفقود</button>
            <button aria-current={view === "found"} onClick={() => setView("found")}>سجّل شخصًا موجودًا</button>
          </nav>
        </div>
      </header>

      <main className="wrap">
        <section className="hero">
          <span className="pill">نموذج أولي · بيانات تجريبية وهمية</span>
          <h1>
            {view === "report" ? "اكتب البلاغ كما تتكلم، ونبحث عنه في كل المراكز" : "كل تسجيل قد يكون الخبر الذي تنتظره عائلة"}
          </h1>
          <p>
            {view === "report"
              ? "نستخرج الاسم والعمر والمكان من كلامك، ونطابقه مع المسجّلين في مراكز الإيواء والمستشفيات حتى لو كُتب الاسم بصيغة مختلفة."
              : "سجّل من يصل إلى مركزك، فيقارنه وَصْل مباشرة بالبلاغات المحفوظة ويُبلغ العائلة عند وجود تطابق."}
          </p>
          <dl className="stats">
            <div><dt>مسجّلون</dt><dd>{people.length}</dd></div>
            <div><dt>مراكز ومستشفيات</dt><dd>{centers}</dd></div>
            <div><dt>حد الإشعار</dt><dd>80%</dd></div>
          </dl>
        </section>

        {view === "report" ? (
          <ReportView people={people} onToast={setToast} />
        ) : (
          <FoundView people={people} onAdd={addPerson} onToast={setToast} />
        )}
      </main>

      <footer className="wrap footer">
        <p>وَصْل · فريق Wasl · هاكثون شراع 2026 · مسار المجتمع والأثر الاجتماعي</p>
        <p>كل الأسماء في هذا النموذج وهمية. أرقام الهواتف لا تُعرض، والتواصل يتم عبر المنصة فقط.</p>
      </footer>

      <Toast message={toast} onClose={closeToast} />
    </>
  );
}
