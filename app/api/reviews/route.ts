import { NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/session";
import { db, reviewsFor } from "../../../lib/db";
import { findUser } from "../../../lib/users";

// GET: managers can read any employee (or everyone); employees only themselves.
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const asked = new URL(req.url).searchParams.get("employee") ?? undefined;
  const employeeId = user.role === "manager" ? asked : user.id;
  try {
    return NextResponse.json({ reviews: await reviewsFor(employeeId) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

// POST: managers only. One review per employee per month (re-submitting updates it).
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "manager") return NextResponse.json({ error: "Managers only" }, { status: 403 });
  const b = await req.json().catch(() => null);
  const emp = findUser(b?.employee_id);
  const okScore = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;
  if (!emp || emp.role !== "employee") return NextResponse.json({ error: "Unknown employee" }, { status: 400 });
  if (!/^\d{4}-\d{2}$/.test(b?.month ?? "")) return NextResponse.json({ error: "Month must be YYYY-MM" }, { status: 400 });
  if (![b.output_quality, b.attendance, b.teamwork].every(okScore)) {
    return NextResponse.json({ error: "Scores must be whole numbers from 1 to 5" }, { status: 400 });
  }
  const comment = String(b.comment ?? "").trim();
  if (comment.length < 5) return NextResponse.json({ error: "Please write a comment" }, { status: 400 });

  const row = {
    employee_id: emp.id,
    manager_id: user.id,
    month: `${b.month}-01`,
    output_quality: b.output_quality,
    attendance: b.attendance,
    teamwork: b.teamwork,
    comment: comment.slice(0, 2000),
    ai_assisted: Boolean(b.ai_assisted),
    created_at: new Date().toISOString(),
  };
  const { data, error } = await db().from("reviews").upsert(row, { onConflict: "employee_id,month" }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ review: data });
}
