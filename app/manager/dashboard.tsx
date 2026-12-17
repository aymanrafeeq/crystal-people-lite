"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Review } from "../../lib/db";
import type { User } from "../../lib/users";
import { avg, DIMENSIONS, DimKey, monthLabel } from "../../lib/insights";
import { colorFor, GrowthSummary, Timeline, TopBar } from "../components";

interface Flag { level: "warn" | "info"; message: string; source: "rule" | "ai" }
type ScoreState = Record<DimKey, number>;

function thisMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function ManagerDashboard({ name, title, employees }: { name: string; title: string; employees: User[] }) {
  const [all, setAll] = useState<Review[]>([]);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<string>(employees[0].id);
  const [month, setMonth] = useState(thisMonth());
  const [scores, setScores] = useState<ScoreState>({ output_quality: 0, attendance: 0, teamwork: 0 });
  const [comment, setComment] = useState("");
  const [draft, setDraft] = useState<string | null>(null);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [aiNote, setAiNote] = useState("");
  const [usedAi, setUsedAi] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState<"" | "ai" | "save">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/reviews");
    const d = await r.json();
    if (!r.ok) setLoadError(d.error ?? "Could not load reviews");
    else { setAll(d.reviews); setLoadError(""); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const emp = employees.find((e) => e.id === selected)!;
  const empReviews = useMemo(() => all.filter((r) => r.employee_id === selected), [all, selected]);
  const existing = empReviews.find((r) => r.month === `${month}-01`);

  // Load the saved review for this employee+month into the form (edit), or reset it.
  useEffect(() => {
    if (existing) {
      setScores({ output_quality: existing.output_quality, attendance: existing.attendance, teamwork: existing.teamwork });
      setComment(existing.comment);
      setUsedAi(existing.ai_assisted);
    } else {
      setScores({ output_quality: 0, attendance: 0, teamwork: 0 });
      setComment("");
      setUsedAi(false);
    }
    setDraft(null); setFlags([]); setAiNote(""); setChecked(false);
  }, [selected, month, existing]);
  useEffect(() => { setMsg(null); }, [selected, month]);

  const allScored = DIMENSIONS.every(({ key }) => scores[key] >= 1);
  const reviewedThisMonth = new Set(all.filter((r) => r.month === `${month}-01`).map((r) => r.employee_id));
  const latestAvg = (id: string) => {
    const rs = all.filter((r) => r.employee_id === id).sort((a, b) => b.month.localeCompare(a.month));
    return rs.length ? avg(rs[0]) : null;
  };

  async function assist() {
    setBusy("ai"); setMsg(null); setAiNote("");
    const r = await fetch("/api/ai/assist", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: selected, month, ...scores, notes: comment }),
    });
    const d = await r.json();
    setBusy("");
    if (!r.ok) return setMsg({ ok: false, text: d.error ?? "AI request failed" });
    setDraft(d.comment); setFlags(d.flags ?? []); if (d.note) setAiNote(d.note); setChecked(true);
  }

  async function save() {
    setBusy("save"); setMsg(null);
    const r = await fetch("/api/reviews", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: selected, month, ...scores, comment, ai_assisted: usedAi }),
    });
    const d = await r.json();
    setBusy("");
    if (!r.ok) return setMsg({ ok: false, text: d.error ?? "Could not save" });
    setMsg({ ok: true, text: `Saved ${emp.name}'s review for ${monthLabel(`${month}-01`)}.` });
    await load();
    setRefreshKey((k) => k + 1);
  }

  const done = reviewedThisMonth.size;
  const shown = employees.filter((e) => e.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <TopBar name={name} role={title} />
      <main className="wrap">
        <div className="endpoint"><b>LIVE</b>/team/check-ins/{month}</div>
        <h1>Team <em>check-ins.</em></h1>
        <p className="sub">{done} of {employees.length} reviewed for {monthLabel(`${month}-01`)}</p>
        {loadError && <p className="error">{loadError}</p>}
        <div className="grid">
          <aside className="card">
            <label className="field"><span>Month</span>
              <input type="month" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </label>
            <input type="text" placeholder="Search team…" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ marginBottom: 10 }} />
            <ul className="team">
              {shown.map((e) => {
                const la = latestAvg(e.id);
                return (
                  <li key={e.id}>
                    <button className={e.id === selected ? "active" : ""} onClick={() => setSelected(e.id)}>
                      <span><div className="name">{e.name}</div><div className="role">{e.title}{la !== null && <> · last avg <b style={{ color: colorFor(Math.round(la)) }}>{la}</b></>}</div></span>
                      <span className={`pill ${reviewedThisMonth.has(e.id) ? "done" : ""}`}>{reviewedThisMonth.has(e.id) ? "Done" : "To do"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section>
            <div className="card">
              <div className="endpoint"><b>{existing ? "PUT" : "POST"}</b>/reviews</div>
              <h2>{existing ? "Edit review" : "New review"}: {emp.name} · {monthLabel(`${month}-01`)}</h2>
              {DIMENSIONS.map(({ key, label }) => (
                <div className="scorerow" key={key}>
                  <span className="lbl">{label}</span>
                  <div className="picker" role="radiogroup" aria-label={label}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={scores[key] === n} className={scores[key] === n ? "on" : ""}
                        onClick={() => setScores((s) => ({ ...s, [key]: n }))}>{n}</button>
                    ))}
                  </div>
                </div>
              ))}

              <label className="field"><span>comment: rough notes are fine, AI can turn them into clear feedback</span>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)}
                  placeholder="e.g. missed 2 days w/o notice, but handled the Diwali dispatch rush well, helped new joiners on WMS" />
              </label>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="btn ghost" onClick={assist} disabled={!allScored || busy !== ""}>
                  {busy === "ai" ? "Thinking…" : "✦ Draft feedback & check review"}
                </button>
                <button className="btn" onClick={save} disabled={!allScored || comment.trim().length < 5 || busy !== ""}>
                  {busy === "save" ? "Saving…" : existing ? "Update review" : "Submit review"}
                </button>
              </div>
              {!allScored && <p className="muted" style={{ marginTop: 8 }}>Score all three areas to continue.</p>}
              {msg && <p className={msg.ok ? "ok" : "error"}>{msg.text}</p>}

              {checked && (
                <div className="ai-box">
                  <div className="term-top"><span /><span /><span /><em>ai-review-assistant</em></div>
                  <div className="term-body">
                    <p className="prompt"><b>$ review</b> {emp.name} · {monthLabel(`${month}-01`)}</p>
                    {aiNote && <p className="muted">{aiNote}</p>}
                    {draft && (
                      <>
                        <p className="draft">{draft}</p>
                        <button className="btn small" onClick={() => { setComment(draft); setUsedAi(true); setDraft(null); }}>Use this draft</button>
                        <span className="muted" style={{ marginLeft: 10 }}>You can still edit it before submitting.</span>
                      </>
                    )}
                    {flags.length > 0 ? (
                      <ul className="flags">
                        {flags.map((f, i) => (
                          <li key={i} className={f.level}><span className="src">{f.source === "ai" ? "AI check" : "Rule"}</span>{f.message}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="ai-ok" style={{ marginTop: draft ? 14 : 0 }}>✓ No issues found in this review.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <GrowthSummary employeeId={selected} refreshKey={refreshKey + empReviews.length} forManager />

            <div className="card">
              <h2>{emp.name}&apos;s history</h2>
              <Timeline reviews={empReviews} />
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
