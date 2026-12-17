import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/session";
import { reviewsFor } from "../../../../lib/db";
import { findUser } from "../../../../lib/users";
import { aiProvider, generateJSON } from "../../../../lib/ai";
import { computeInsights, Flag, monthLabel, ruleFlags, Scores } from "../../../../lib/insights";

// Manager review assistant:
// 1) turns rough notes into clear, specific feedback grounded in the scores and past months
// 2) checks the review for problems (score/comment mismatch, vague or unfair wording)
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "manager") return NextResponse.json({ error: "Managers only" }, { status: 403 });
  const b = await req.json().catch(() => null);
  const emp = findUser(b?.employee_id);
  if (!emp || emp.role !== "employee") return NextResponse.json({ error: "Unknown employee" }, { status: 400 });
  const scores: Scores = { output_quality: b.output_quality, attendance: b.attendance, teamwork: b.teamwork };
  const notes = String(b.notes ?? "").slice(0, 2000);
  const month = `${b.month}-01`;

  const history = (await reviewsFor(emp.id)).filter((r) => r.month < month);
  const previous = history.length ? history[history.length - 1] : null;
  const insights = computeInsights([...history, { ...scores, month, employee_id: emp.id, manager_id: user.id, comment: "", ai_assisted: false }]);
  const rules = ruleFlags(scores, notes, previous);

  if (!aiProvider()) {
    return NextResponse.json({ comment: null, flags: rules, note: "AI key not configured: showing rule-based checks only." });
  }

  const system = `You help a manager at Crystal Group (a cold-chain logistics company) write fair, specific monthly performance feedback.
Rules:
- Use ONLY facts from the manager's notes and the numbers given. Never invent incidents, projects or numbers.
- Write the comment to the employee in second person ("you"), 70-140 words, warm but direct.
- For any dimension scored 3 or lower, name it and give one concrete next step.
- Mention a real trend from the history when there is one (e.g. "Teamwork is up from 2 to 4").
- If the notes are empty or too thin to support a dimension, write what you can and say so in checks instead of making things up.
Checks: list problems with the REVIEW (not the employee): scores that contradict the notes, low scores without a reason, vague or personal language, possible bias. Keep each under 30 words. Empty list if none.
Return JSON: {"comment": string, "checks": [{"level": "warn" | "info", "message": string}]}`;

  const prompt = JSON.stringify({
    employee: { name: emp.name, role: emp.title },
    month: monthLabel(month),
    scores_this_month: scores,
    manager_notes: notes || "(no notes written)",
    computed_trends: insights.dims.map((d) => ({ dimension: d.label, now: d.latest, last_month: d.previous, change: d.change, average: d.average, months_declining: d.declineStreak })),
    previous_reviews: history.slice(-4).map((r) => ({ month: monthLabel(r.month), output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork, comment: r.comment })),
  });

  try {
    const out = await generateJSON<{ comment: string; checks: { level: string; message: string }[] }>(system, prompt);
    const aiFlags: Flag[] = (out.checks ?? []).slice(0, 5).map((c) => ({ level: c.level === "warn" ? "warn" : "info", message: String(c.message), source: "ai" }));
    return NextResponse.json({ comment: String(out.comment ?? "").trim(), flags: [...rules, ...aiFlags] });
  } catch (e) {
    return NextResponse.json({ comment: null, flags: rules, note: `AI unavailable (${(e as Error).message.slice(0, 80)}). Showing rule-based checks only.` });
  }
}
