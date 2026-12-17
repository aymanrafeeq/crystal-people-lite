"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm({ users }: { users: { id: string; label: string }[] }) {
  const router = useRouter();
  const [userId, setUserId] = useState(users[0].id);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, password }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Login failed");
    router.push(data.role === "manager" ? "/manager" : "/employee");
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      <label className="field">
        <span>User</span>
        <select value={userId} onChange={(e) => setUserId(e.target.value)}>
          <optgroup label="Manager">{users.slice(0, 1).map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</optgroup>
          <optgroup label="Employees">{users.slice(1).map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</optgroup>
        </select>
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </label>
      <button className="btn" style={{ width: "100%" }} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
