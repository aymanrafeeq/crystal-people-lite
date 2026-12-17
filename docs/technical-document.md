# Crystal People (Lite): Technical Document

**Stack:** Next.js 15 (App Router, React 19, TypeScript) · Supabase Postgres · Google Gemini 2.5 Flash or Groq Llama 3.3 (free tiers) · Vercel

## Architecture
The browser → Next.js server routes → Supabase / AI API. The browser never talks to Supabase or the AI provider directly, so no keys reach the client.

| Route | Who | What |
|---|---|---|
| `POST /api/login` | anyone | checks hardcoded user and password, sets an HMAC-signed httpOnly cookie |
| `GET /api/reviews` | manager: any employee · employee: only self | review history, ordered by month |
| `POST /api/reviews` | manager | validates 1–5 integer scores and comment, then **upserts** on `(employee_id, month)` (one review per month, editable) |
| `POST /api/ai/assist` | manager | feedback draft + review checks |
| `GET /api/ai/summary` | manager / that employee | growth summary |

Role checks happen on the server for every request. The signed cookie stops a user from changing their own id or role.

## Data model (Supabase)
`reviews(id uuid, employee_id, manager_id, month date (1st of month), output_quality, attendance, teamwork smallint 1–5 CHECK, comment, ai_assisted bool, created_at)` with `UNIQUE(employee_id, month)`. Row Level Security is enabled with **no policies**, so the public anon key can't read or write anything. Only the server's service-role key can. `ai_assisted` records whether the final comment came from an AI draft, for transparency.

## AI design
**Problem chosen:** feedback quality. Scores alone don't help an employee improve, and managers writing 20 reviews a month tend to write short, vague comments. The AI is used where it changes the result:
1. **Draft from notes.** Rough notes become specific, actionable feedback. Every area scored 3 or lower gets a concrete next step.
2. **Review checks.** It flags low scores with no reason, scores that contradict the comment, unexplained drops, and vague or personal wording. Fixing these before submit means the employee gets fair feedback.
3. **Growth summary.** It turns months of history into two strengths and two next actions for the employee.

**Grounding:** month-over-month changes, averages and decline streaks are computed in `lib/insights.ts` and sent with the notes and the last four reviews. The prompt forbids inventing incidents or numbers. Output is requested as **JSON** (`responseMimeType` / `response_format`) and validated before use.
**Human in control:** the AI never saves anything. The manager reads the draft, can edit it, and submits.
**Reliability:** rule-based checks (`ruleFlags`) and a computed summary run without AI, so the app keeps working if the key is missing or the free tier is rate-limited. Provider is chosen by env var (Gemini first, else Groq).

## Trade-offs and next steps
- Hardcoded users (allowed by the brief) → Supabase Auth with a `role` claim, and RLS policies per user.
- AI summaries are generated on request → cache per employee and invalidate when a new review is saved.
- Add a manager team view: AI-detected team-wide patterns (for example, attendance falling across a shift), and CSV export.
- Tests for `insights.ts` and the API validation, plus prompt evaluation with sample reviews.
