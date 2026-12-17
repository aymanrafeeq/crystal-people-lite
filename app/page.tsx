import { redirect } from "next/navigation";
import { getSessionUser } from "../lib/session";
import { DEMO_PASSWORD, USERS } from "../lib/users";
import LoginForm from "./login-form";
import { Brand, ThemeToggle } from "./components";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "manager" ? "/manager" : "/employee");
  return (
    <>
      <header className="topbar">
        <Brand />
        <div className="who"><ThemeToggle /></div>
      </header>
      <main className="login">
        <section>
          <span className="status"><i />Crystal Group · 20 people · monthly check-ins</span>
          <h1>Crystal People<br /><em>Lite.</em></h1>
          <p className="lede">
            Managers score Output Quality, Attendance and Teamwork each month. An AI assistant turns rough notes into
            fair, specific feedback, and employees see their progress on a timeline.
          </p>
          <div className="card">
            <LoginForm users={USERS.map((u) => ({ id: u.id, label: `${u.name} (${u.role === "manager" ? "Manager" : u.title})` }))} />
            <p className="muted" style={{ marginTop: 16 }}>
              Demo: pick any user. Password for every account: <code>{DEMO_PASSWORD}</code>
            </p>
          </div>
        </section>

        <div className="term" aria-hidden="true">
          <div className="term-top"><span /><span /><span /><em>ai-review-assistant</em></div>
          <pre>
<span className="t-dim">$</span> <span className="t-key">POST</span> /api/ai/assist{"\n"}
<span className="t-dim">  employee:</span> <span className="t-str">&quot;Aarav Mehta&quot;</span>{"\n"}
<span className="t-dim">  scores:  </span> quality <span className="t-str">2</span> · attendance <span className="t-str">4</span> · teamwork <span className="t-str">5</span>{"\n"}
<span className="t-dim">  notes:   </span> <span className="t-str">&quot;3 manifest errors, helped</span>{"\n"}
<span className="t-str">             2 new joiners learn WMS&quot;</span>{"\n"}
{"\n"}
<span className="t-ok">✓ draft</span>  <span className="t-dim">grounded in the notes + trends</span>{"\n"}
<span className="t-ok">✓ trend</span>  teamwork <span className="t-key">3 → 5</span>, quality <span className="t-key">4 → 2</span>{"\n"}
<span className="t-str">! check</span>  low score needs a next step{"\n"}
<span className="t-ok">✓ human</span>  manager edits, then submits{"\n"}
{"\n"}
<span className="t-dim">$</span> <span className="caret" />
          </pre>
        </div>
      </main>
    </>
  );
}
