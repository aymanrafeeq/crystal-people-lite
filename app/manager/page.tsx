import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/session";
import { EMPLOYEE_USERS } from "../../lib/users";
import ManagerDashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function ManagerPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "manager") redirect("/employee");
  return <ManagerDashboard name={user.name} title={user.title} employees={EMPLOYEE_USERS} />;
}
