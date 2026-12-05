import { NextResponse } from "next/server";
import type { ExtractResponse, Report } from "@/lib/types.ts";
import { extractWithRules } from "@/lib/extract-rules.ts";
import { buildPrompt } from "@/lib/prompt.ts";
import { findRegion } from "@/lib/regions.ts";

export const runtime = "nodejs";

const MAX_LEN = 1000;

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function parseReport(raw: string): Report | null {
  const json = raw.match(/\{[\s\S]*\}/);
  if (!json) return null;
  try {
    const o = JSON.parse(json[0]);
    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
    const age = typeof o.age === "number" ? Math.round(o.age) : typeof o.age === "string" && /^\d+$/.test(o.age) ? Number(o.age) : null;
    const lastSeen = str(o.last_seen);
    const region = str(o.region);
    return {
      name: str(o.name),
      age,
      region: region ? findRegion(region) ?? region : null,
      last_seen: lastSeen && /^\d{4}-\d{2}-\d{2}$/.test(lastSeen) ? lastSeen : null,
    };
  } catch {
    return null;
  }
}

async function extractWithAI(text: string, apiKey: string): Promise<Report> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
        max_tokens: 300,
        temperature: 0,
        system: buildPrompt(todayISO()),
        messages: [{ role: "user", content: text }],
      }),
    });
    if (!res.ok) throw new Error(`AI ${res.status}`);
    const data = await res.json();
    const out = (data.content ?? []).map((c: { text?: string }) => c.text ?? "").join("");
    const report = parseReport(out);
    if (!report) throw new Error("صيغة مخرج غير صالحة");
    return report;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  let text = "";
  try {
    const body = await req.json();
    text = typeof body.text === "string" ? body.text.slice(0, MAX_LEN) : "";
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  if (!text.trim()) return NextResponse.json({ error: "اكتب نص البلاغ أولًا" }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    try {
      const report = await extractWithAI(text, apiKey);
      return NextResponse.json<ExtractResponse>({ report, source: "ai" });
    } catch (e) {
      const report = extractWithRules(text);
      return NextResponse.json<ExtractResponse>({ report, source: "rules", aiError: (e as Error).message });
    }
  }

  return NextResponse.json<ExtractResponse>({ report: extractWithRules(text), source: "rules" });
}
