import { NextResponse } from "next/server";
import { DEMO_PASSWORD, findUser } from "../../../lib/users";
import { setSession } from "../../../lib/session";

export async function POST(req: Request) {
  const { userId, password } = await req.json().catch(() => ({}));
  const user = findUser(userId);
  if (!user || password !== DEMO_PASSWORD) {
    return NextResponse.json({ error: "Wrong user or password" }, { status: 401 });
  }
  await setSession(user.id);
  return NextResponse.json({ role: user.role });
}
