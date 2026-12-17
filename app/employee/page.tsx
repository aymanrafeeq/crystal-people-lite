import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/session";
import EmployeeDashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function EmployeePage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "employee") redirect("/manager");
  return <EmployeeDashboard name={user.name} title={user.title} />;
}
