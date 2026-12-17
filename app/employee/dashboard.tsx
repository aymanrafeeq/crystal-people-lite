"use client";

import { useEffect, useState } from "react";
import type { Review } from "../../lib/db";
import { computeInsights } from "../../lib/insights";
import { GrowthSummary, Timeline, TopBar } from "../components";

export default function EmployeeDashboard({ name, title }: { name: string; title: string }) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/reviews").then(async (r) => {
      const d = await r.json();
      if (!r.ok) setError(d.error ?? "Could not load reviews");
      else setReviews(d.reviews);
    });
  }, []);
  const ins = reviews ? computeInsights(reviews) : null;

  return (
    <>
      <TopBar name={name} role={title} />
      <main className="wrap">
        <div className="endpoint"><b>GET</b>/me/check-ins</div>
        <h1>Your <em>check-ins.</em></h1>
        <p className="sub">Monthly scores and feedback from your manager</p>
        {error && <p className="error">{error}</p>}
        {ins && ins.months > 0 && (
          <div className="stats">
            <div className="stat"><div className="v">{ins.overallLatest}/5</div><div className="k">Latest average</div></div>
            <div className="stat"><div className="v">{ins.overallAverage}/5</div><div className="k">All-time average</div></div>
            <div className="stat"><div className="v">{ins.months}</div><div className="k">Months reviewed</div></div>
            {ins.strongest && <div className="stat"><div className="v txt">{ins.strongest}</div><div className="k">Strongest area</div></div>}
          </div>
        )}
        <div className="grid">
          <div><GrowthSummary refreshKey={0} /></div>
          <div className="card">
            <h2>Timeline</h2>
            {reviews === null && !error ? <p className="muted">Loading…</p> : <Timeline reviews={reviews ?? []} />}
          </div>
        </div>
      </main>
    </>
  );
}
