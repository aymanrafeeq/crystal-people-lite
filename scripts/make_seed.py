"""Generates supabase/seed.sql (compact: comments built in SQL from templates) and
lib/demo-data.json (the same rows, for demo mode). Aug-Nov 2026 for 20 employees."""
import json, random
random.seed(17)
EMP = [f"e{i:02d}" for i in range(1, 21)]
MONTHS = ["2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"]
K = ["output_quality", "attendance", "teamwork"]
GOOD = {
 "output_quality": ["Your shipment documentation was accurate and on time all month.", "Temperature logs were complete with no gaps flagged by QA.", "You closed your tickets quickly and the quality held up."],
 "attendance": ["You were on time for every shift, including the early dispatch slots.", "Attendance was solid, with leave planned well in advance."],
 "teamwork": ["You stepped in to cover the night shift handover when the team was short.", "New joiners mentioned your help getting started on the WMS.", "You kept the transport team updated without being asked."],
}
LOW = {
 "output_quality": ["Two dispatch manifests had errors that had to be corrected by the client. Please double-check manifests before sign-off.", "Several temperature log entries were missing this month. Set a reminder at each checkpoint."],
 "attendance": ["You were late on four shifts and missed one without notice. Please inform the shift lead before your shift if you will be late.", "Two unplanned absences affected the morning loading schedule."],
 "teamwork": ["The handover notes to the next shift were often incomplete, which slowed them down.", "There was friction with the warehouse team over slot planning. Let's talk it through together."],
}
MID = {"output_quality": "Work quality was steady, with room to be more careful on details.",
       "attendance": "Attendance was mostly fine, with a couple of late starts.",
       "teamwork": "You work well with your own team. Try to share updates more with other teams too."}

def pick(k, score, n):  # n = employee number + month index (same formula in SQL)
    if score >= 4: return GOOD[k][n % len(GOOD[k])]
    if score <= 2: return LOW[k][n % len(LOW[k])]
    return MID[k]

rows, values = [], []
for ei, e in enumerate(EMP, 1):
    base = {k: random.randint(2, 4) for k in K}
    drift = {k: random.choice([-1, 0, 0, 1]) for k in K}
    for mi, m in enumerate(MONTHS):
        s = {k: max(1, min(5, base[k] + drift[k] * mi + random.choice([-1, 0, 0, 0, 1]))) for k in K}
        rows.append(dict(employee_id=e, manager_id="m01", month=m, **s,
                         comment=" ".join(pick(k, s[k], ei + mi) for k in K), ai_assisted=False,
                         created_at=m[:8] + "28T10:00:00Z"))
        values.append(f"({ei},{mi},{s['output_quality']},{s['attendance']},{s['teamwork']})")

q = lambda x: "'" + x.replace("'", "''") + "'"
arr = lambda xs: "array[" + ",".join(q(x) for x in xs) + "]"
def case(k, col):
    return (f"case when {col}>=4 then ({arr(GOOD[k])})[1+(n+m)%{len(GOOD[k])}] "
            f"when {col}<=2 then ({arr(LOW[k])})[1+(n+m)%{len(LOW[k])}] else {q(MID[k])} end")
sql = f"""-- Demo data: Aug-Nov 2026 reviews for the 20 demo employees (December is left for the live demo).
-- Columns in t: employee number, month index (0 = Aug 2026), output_quality, attendance, teamwork.
insert into public.reviews (employee_id, manager_id, month, output_quality, attendance, teamwork, comment, ai_assisted, created_at)
select 'e' || lpad(n::text, 2, '0'), 'm01', (date '2026-08-01' + make_interval(months => m))::date, oq, at, tw,
  concat_ws(' ', {case('output_quality', 'oq')},
    {case('attendance', 'at')},
    {case('teamwork', 'tw')}),
  false, (date '2026-08-01' + make_interval(months => m, days => 27))::timestamptz
from (values {",".join(values)}) as t(n, m, oq, at, tw)
on conflict (employee_id, month) do nothing;
"""
open("supabase/seed.sql", "w").write(sql)
json.dump(rows, open("lib/demo-data.json", "w"), indent=0)
print(len(rows), "rows,", len(sql), "bytes")
