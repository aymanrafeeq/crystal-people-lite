"""Generates supabase/seed.sql: Aug-Nov 2026 reviews for the 20 demo employees."""
import random
random.seed(17)
EMP = [f"e{i:02d}" for i in range(1, 21)]
MONTHS = ["2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"]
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
def comment(s):
    parts = []
    for k in ["output_quality", "attendance", "teamwork"]:
        parts.append(random.choice(GOOD[k]) if s[k] >= 4 else random.choice(LOW[k]) if s[k] <= 2 else
                     {"output_quality": "Work quality was steady, with room to be more careful on details.",
                      "attendance": "Attendance was mostly fine, with a couple of late starts.",
                      "teamwork": "You work well with your own team. Try to share updates more with other teams too."}[k])
    return " ".join(parts)
rows = []
jrows = []
for e in EMP:
    base = {k: random.randint(2, 4) for k in ["output_quality", "attendance", "teamwork"]}
    drift = {k: random.choice([-1, 0, 0, 1]) for k in base}
    for i, m in enumerate(MONTHS):
        s = {k: max(1, min(5, base[k] + (drift[k] * i + random.choice([-1, 0, 0, 0, 1])) // 1)) for k in base}
        raw = comment(s)
        jrows.append(dict(employee_id=e, manager_id="m01", month=m, output_quality=s["output_quality"], attendance=s["attendance"], teamwork=s["teamwork"], comment=raw, ai_assisted=False, created_at=m[:8] + "28T10:00:00Z"))
        c = raw.replace("'", "''")
        rows.append(f"('{e}','m01','{m}',{s['output_quality']},{s['attendance']},{s['teamwork']},'{c}',false,'{m}'::date + interval '27 days')")
sql = ("insert into public.reviews (employee_id, manager_id, month, output_quality, attendance, teamwork, comment, ai_assisted, created_at) values\n"
       + ",\n".join(rows) + "\non conflict (employee_id, month) do nothing;\n")
open("supabase/seed.sql", "w").write("-- Demo data: Aug-Nov 2026 reviews (December is left for the live demo).\n" + sql)
import json
json.dump(jrows, open("lib/demo-data.json", "w"), indent=0)
print(len(rows), "rows")
