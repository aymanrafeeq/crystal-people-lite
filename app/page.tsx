import { redirect } from "next/navigation";
import { getSessionUser } from "../lib/session";
import { DEMO_PASSWORD, USERS } from "../lib/users";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "manager" ? "/manager" : "/employee");
  return (
    <main className="login">
      <div className="card">
        <h1>Crystal People <span className="muted">Lite</span></h1>
        <p className="sub">Monthly performance check-ins</p>
        <LoginForm users={USERS.map((u) => ({ id: u.id, label: `${u.name} (${u.role === "manager" ? "Manager" : u.title})` }))} />
        <p className="muted" style={{ marginTop: 18 }}>
          Demo: pick any user. Password for every account: <code>{DEMO_PASSWORD}</code>
        </p>
      </div>
    </main>
  );
}
