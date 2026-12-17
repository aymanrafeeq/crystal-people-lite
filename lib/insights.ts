import type { Review } from "./db";

// Deterministic analysis of a review history. These facts are computed in code and
// handed to the AI, so the AI writes about real numbers instead of guessing them.
export const DIMENSIONS = [
  { key: "output_quality", label: "Output Quality" },
  { key: "attendance", label: "Attendance" },
  { key: "teamwork", label: "Teamwork" },
] as const;
export type DimKey = (typeof DIMENSIONS)[number]["key"];

export interface Scores {
  output_quality: number;
  attendance: number;
  teamwork: number;
}

export function avg(r: Scores): number {
  return Math.round(((r.output_quality + r.attendance + r.teamwork) / 3) * 10) / 10;
}

export function monthLabel(month: string): string {
  const d = new Date(month + "T00:00:00Z");
  return d.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

export interface DimTrend {
  key: DimKey;
  label: string;
  latest: number;
  previous: number | null;
  change: number | null;
  average: number;
  declineStreak: number; // consecutive months it went down, ending at latest
}

export interface Insights {
  months: number;
  overallLatest: number | null;
  overallAverage: number | null;
  dims: DimTrend[];
  strongest: string | null;
  weakest: string | null;
}

export function computeInsights(history: Review[]): Insights {
  const h = [...history].sort((a, b) => a.month.localeCompare(b.month));
  if (h.length === 0) {
    return { months: 0, overallLatest: null, overallAverage: null, dims: [], strongest: null, weakest: null };
  }
  const last = h[h.length - 1];
  const prev = h.length > 1 ? h[h.length - 2] : null;
  const dims: DimTrend[] = DIMENSIONS.map(({ key, label }) => {
    let streak = 0;
    for (let i = h.length - 1; i > 0 && h[i][key] < h[i - 1][key]; i--) streak++;
    const average = Math.round((h.reduce((s, r) => s + r[key], 0) / h.length) * 10) / 10;
    return {
      key,
      label,
      latest: last[key],
      previous: prev ? prev[key] : null,
      change: prev ? last[key] - prev[key] : null,
      average,
      declineStreak: streak,
    };
  });
  const byAvg = [...dims].sort((a, b) => b.average - a.average);
  return {
    months: h.length,
    overallLatest: avg(last),
    overallAverage: Math.round((h.reduce((s, r) => s + avg(r), 0) / h.length) * 10) / 10,
    dims,
    strongest: byAvg[0].average !== byAvg[byAvg.length - 1].average ? byAvg[0].label : null,
    weakest: byAvg[0].average !== byAvg[byAvg.length - 1].average ? byAvg[byAvg.length - 1].label : null,
  };
}

export interface Flag {
  level: "warn" | "info";
  message: string;
  source: "rule" | "ai";
}

// Words that count as "the comment talks about this area".
const MENTIONS: Record<DimKey, RegExp> = {
  output_quality: /output|quality|error|mistake|accura|manifest|log|document|deliver|deadline|rework|ticket|task|work/i,
  attendance: /attend|late|absen|on time|punctual|leave|shift|missed|days? off|notice/i,
  teamwork: /team|help|collab|handover|support|colleague|communicat|conflict|friction|cooperat|mentor/i,
};

// Rule-based checks that run even without an AI key.
export function ruleFlags(scores: Scores, comment: string, previous: Review | null): Flag[] {
  const flags: Flag[] = [];
  const text = comment.trim();
  const words = text ? text.split(/\s+/).length : 0;
  for (const { key, label } of DIMENSIONS) {
    if (scores[key] <= 2 && !MENTIONS[key].test(text)) {
      flags.push({ level: "warn", source: "rule", message: `${label} is ${scores[key]}/5 but the comment doesn't mention it. Low scores need a reason the employee can act on.` });
    }
    if (previous && previous[key] - scores[key] >= 2 && !MENTIONS[key].test(text)) {
      flags.push({ level: "warn", source: "rule", message: `${label} dropped from ${previous[key]} to ${scores[key]} since last month. Explain what changed.` });
    }
  }
  if (words > 0 && words < 12) {
    flags.push({ level: "info", source: "rule", message: `The comment is only ${words} word${words === 1 ? "" : "s"}. Specific examples make feedback more useful.` });
  }
  return flags;
}

// Plain-language trend lines, e.g. "Attendance: 3 → 4 (up 1 from last month)".
// Given to the AI as ready-made facts so it can't misread the direction of a change.
export function trendLines(ins: Insights): string[] {
  return ins.dims.map((d) => {
    const change = d.change === null ? "first review" :
      d.change === 0 ? `same as last month (${d.previous})` :
      `${d.previous} → ${d.latest} (${d.change > 0 ? "up" : "down"} ${Math.abs(d.change)} from last month)`;
    const streak = d.declineStreak >= 2 ? `, declining ${d.declineStreak} months in a row` : "";
    return `${d.label}: now ${d.latest}/5, ${change}, average ${d.average}/5${streak}`;
  });
}
