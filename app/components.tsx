"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Review } from "../lib/db";
import { avg, DIMENSIONS, monthLabel } from "../lib/insights";

export function colorFor(score: number): string {
  return score >= 4 ? "var(--good)" : score === 3 ? "var(--mid)" : "var(--bad)";
}

export function TopBar({ name, role }: { name: string; role: string }) {
  const router = useRouter();
  return (
    <header className="topbar">
      <div className="brand">Crystal <span>People</span> <span className="muted">Lite</span></div>
      <div className="who">
        <span>{name} · {role}</span>
        <button className="btn ghost small" onClick={async () => { await fetch("/api/logout", { method: "POST" }); router.push("/"); }}>
          Log out
        </button>
      </div>
    </header>
  );
}

export function Timeline({ reviews }: { reviews: Review[] }) {
  const sorted = [...reviews].sort((a, b) => b.month.localeCompare(a.month));
  if (sorted.length === 0) return <div className="empty">No reviews yet.</div>;
  return (
    <ul className="timeline">
      {sorted.map((r, i) => {
        const prev = sorted[i + 1];
        return (
          <li key={r.month}>
            <div className="tl-head">
              <span className="tl-month">{monthLabel(r.month)}</span>
              <span className="muted">Average {avg(r)}/5{r.ai_assisted ? " · written with AI help" : ""}</span>
            </div>
            <div className="bars">
              {DIMENSIONS.map(({ key, label }) => {
                const d = prev ? r[key] - prev[key] : 0;
                return (
                  <div className="bar" key={key}>
                    <div className="top">
                      <span>{label}</span>
                      <span>
                        <b style={{ color: colorFor(r[key]) }}>{r[key]}</b>/5
                        {d !== 0 && <span className={`delta ${d > 0 ? "up" : "down"}`}>{d > 0 ? `▲${d}` : `▼${-d}`}</span>}
                      </span>
                    </div>
                    <div className="track"><div className="fill" style={{ width: `${r[key] * 20}%`, background: colorFor(r[key]) }} /></div>
                  </div>
                );
              })}
            </div>
            <div className="comment">{r.comment}</div>
          </li>
        );
      })}
    </ul>
  );
}

interface Summary {
  headline: string;
  strengths: string[];
  focus: { area: string; action: string }[];
  ai: boolean;
}

export function GrowthSummary({ employeeId, refreshKey, forManager }: { employeeId?: string; refreshKey: number; forManager?: boolean }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const q = employeeId ? `?employee=${employeeId}` : "";
    fetch(`/api/ai/summary${q}`)
      .then((r) => r.json())
      .then((d) => setSummary(d.summary ?? null))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, [employeeId, refreshKey]);

  return (
    <div className="card summary">
      <span className="ai-tag">{summary && !summary.ai ? "Auto summary" : "AI growth summary"}</span>
      {loading ? (
        <p className="muted">Reading the review history…</p>
      ) : !summary ? (
        <p className="muted">A summary appears after the first review.</p>
      ) : (
        <>
          <p className="headline">{summary.headline}</p>
          {summary.strengths.length > 0 && (<><h3>Going well</h3><ul>{summary.strengths.map((s) => <li key={s}>{s}</li>)}</ul></>)}
          {summary.focus.length > 0 && (
            <>
              <h3>{forManager ? "Suggested focus for them" : "Focus for next month"}</h3>
              <ul>{summary.focus.map((f) => <li key={f.area}><b>{f.area}:</b> {f.action}</li>)}</ul>
            </>
          )}
          <p className="muted" style={{ marginTop: 12 }}>Based only on the scores and comments below.</p>
        </>
      )}
    </div>
  );
}
