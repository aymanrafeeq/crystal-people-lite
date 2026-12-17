// Hardcoded users (the brief allows this instead of a real auth system).
// Every demo account uses the same password, shown on the login page.
export type Role = "manager" | "employee";
export interface User {
  id: string;
  name: string;
  role: Role;
  title: string;
}

export const DEMO_PASSWORD = "crystal123";

export const MANAGER: User = { id: "m01", name: "Ritika Sharma", role: "manager", title: "Operations Manager" };

const EMPLOYEES: [string, string][] = [
  ["Aarav Mehta", "Cold Chain Coordinator"],
  ["Ananya Iyer", "Logistics Executive"],
  ["Arjun Nair", "Warehouse Supervisor"],
  ["Diya Banerjee", "Quality Analyst"],
  ["Farhan Qureshi", "Fleet Planner"],
  ["Ishaan Gupta", "Inventory Executive"],
  ["Kavya Reddy", "Customer Success Executive"],
  ["Karan Malhotra", "Dispatch Lead"],
  ["Meera Pillai", "Accounts Executive"],
  ["Neha Joshi", "HR Executive"],
  ["Nikhil Das", "Maintenance Technician"],
  ["Pooja Saha", "Procurement Executive"],
  ["Rahul Verma", "Route Planner"],
  ["Riya Chatterjee", "Operations Executive"],
  ["Rohan Sinha", "Temperature Monitoring Analyst"],
  ["Sana Khan", "Sales Executive"],
  ["Siddharth Roy", "Warehouse Associate"],
  ["Sneha Kulkarni", "Compliance Executive"],
  ["Tanvi Agarwal", "Data Entry Executive"],
  ["Vikram Bose", "Transport Coordinator"],
];

export const EMPLOYEE_USERS: User[] = EMPLOYEES.map(([name, title], i) => ({
  id: `e${String(i + 1).padStart(2, "0")}`,
  name,
  role: "employee",
  title,
}));

export const USERS: User[] = [MANAGER, ...EMPLOYEE_USERS];

export function findUser(id: string | undefined | null): User | undefined {
  return USERS.find((u) => u.id === id);
}
