import { NextResponse } from "next/server";
import { getSessionUser } from "../../../../lib/session";
import { reviewsFor } from "../../../../lib/db";
import { findUser } from "../../../../lib/users";
import { aiProvider, generateJSON } from "../../../../lib/ai";
import { computeInsights, Insights, monthLabel } from "../../../../lib/insights";

export interface Summary {
  headline: string;
  strengths: string[];
  focus: { area: string; action: string }[];
  ai: boolean;
}

function fallback(ins: Insights): Summary {
  const up = ins.dims.filter((d) => (d.change ?? 0) > 0).map((d) => d.label);
  const down = ins.dims.filter((d) => (d.change ?? 0) < 0).map((d) => d.label);
  return {
    headline: `Average score ${ins.overallLatest}/5 this month (${ins.overallAverage}/5 over ${ins.months} months).` +
      (up.length ? ` Improved: ${up.join(", ")}.` : "") + (down.length ? ` Dropped: ${down.join(", ")}.` : ""),
    strengths: ins.strongest ? [`${ins.strongest} is your most consistent area.`] : [],
    focus: ins.weakest ? [{ area: ins.weakest, action: "Ask your manager for one specific example to work on next month." }] : [],
    ai: false,
  };
}

// Employee growth summary: reads the whole history (scores + written feedback) and
// turns it into "what's going well" and "what to focus on next", with concrete actions.
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const asked = new URL(req.url).searchParams.get("employee");
  const emp = user.role === "manager" ? findUser(asked) : user;
  if (!emp || emp.role !== "employee") return NextResponse.json({ error: "Unknown employee" }, { status: 400 });

  const history = await reviewsFor(emp.id);
  if (history.length === 0) return NextResponse.json({ summary: null });
  const ins = computeInsights(history);
  if (!aiProvider()) return NextResponse.json({ summary: fallback(ins) });

  const system = `You coach an employee at Crystal Group (cold-chain logistics) using their monthly reviews.
Use ONLY the scores, computed trends and manager comments provided. Do not invent events.
Speak to the employee as "you". Be encouraging and practical.
Return JSON: {"headline": string (one sentence, max 30 words, mention the real trend),
"strengths": [max 2 short strings, each backed by the comments or scores],
"focus": [max 2 objects {"area": dimension or theme, "action": one concrete thing to do next month, max 25 words}]}`;
  const prompt = JSON.stringify({
    employee: { name: emp.name, role: emp.title },
    computed: { months_reviewed: ins.months, average_now: ins.overallLatest, average_all_time: ins.overallAverage,
      dims: ins.dims.map((d) => ({ dimension: d.label, now: d.latest, last_month: d.previous, average: d.average, months_declining: d.declineStreak })) },
    reviews: history.slice(-6).map((r) => ({ month: monthLabel(r.month), output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork, comment: r.comment })),
  });
  try {
    const out = await generateJSON<Omit<Summary, "ai">>(system, prompt);
    return NextResponse.json({
      summary: {
        headline: String(out.headline ?? ""),
        strengths: (out.strengths ?? []).slice(0, 2).map(String),
        focus: (out.focus ?? []).slice(0, 2).map((f) => ({ area: String(f.area), action: String(f.action) })),
        ai: true,
      },
    });
  } catch {
    return NextResponse.json({ summary: fallback(ins) });
  }
}
