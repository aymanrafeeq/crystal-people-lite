# Crystal People (Lite)

Monthly performance check-ins for a 20-person team at Crystal Group, built with **Next.js (React)**, **Supabase** and a **free AI API** (Google Gemini or Groq).

- **Manager**: score each team member 1–5 on Output Quality, Attendance and Teamwork, write a comment, submit. An AI review assistant turns rough notes into clear feedback and checks the review before it's saved.
- **Employee**: a timeline of monthly scores and feedback, with month-over-month changes and an AI growth summary ("going well" / "focus for next month").

## Demo logins
Pick any user on the login page. Password for every account: `crystal123`
- Manager: **Ritika Sharma**
- Employees: 20 demo staff (e.g. Aarav Mehta). Reviews for Aug–Nov 2026 are seeded, and December is left for you to fill in.

## How the AI is used
1. **Draft feedback from rough notes.** The manager types quick notes ("late 3 days, handled Diwali rush well"). The AI rewrites them as specific, second-person feedback, names every area scored 3 or lower with one concrete next step, and mentions real trends ("Teamwork is up from 2 to 4").
2. **Review quality check.** Before submitting, the review is checked for problems: low scores with no reason, scores that contradict the comment, sharp drops left unexplained, vague or personal wording. Rule-based checks always run. AI checks add the cases that rules can't catch.
3. **Employee growth summary.** It reads the employee's whole history (scores and comments) and gives two strengths and two concrete focus actions.

Trends (changes, averages, months in a row declining) are **computed in code** and passed to the model, so it only puts real numbers into words and never guesses them. If no AI key is set or the API fails, the app still works, with rule-based checks and a computed summary.

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in Supabase + one AI key + SESSION_SECRET
npm run dev                  # http://localhost:3000
```

## Supabase setup
1. Create a project, open **SQL Editor**, run `supabase/schema.sql`, then `supabase/seed.sql` (demo data).
2. Copy the Project URL and the **service_role** key (Project Settings → API) into `.env.local`.

## Deploy (Vercel)
Import the GitHub repo in Vercel and add the same environment variables. No other configuration is needed.

## Project structure
```
app/
  page.tsx, login-form.tsx     login (hardcoded users, signed httpOnly cookie)
  manager/dashboard.tsx        team list, scoring form, AI assistant, history
  employee/dashboard.tsx       stats, AI growth summary, timeline
  components.tsx               timeline, summary card, top bar
  api/reviews                  GET (role-scoped) / POST (manager, upsert per month)
  api/ai/assist                draft + checks for a review
  api/ai/summary               growth summary for an employee
lib/
  users.ts    hardcoded users        session.ts  HMAC-signed cookie
  db.ts       Supabase (server only) insights.ts trends + rule checks
  ai.ts       Gemini / Groq JSON client
supabase/schema.sql, seed.sql
docs/technical-document.md, docs/note.md
```
