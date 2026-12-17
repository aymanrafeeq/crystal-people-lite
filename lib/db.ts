import { createClient, SupabaseClient } from "@supabase/supabase-js";
import demoData from "./demo-data.json";

export interface Review {
  id?: string;
  employee_id: string;
  manager_id: string;
  month: string; // YYYY-MM-01
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  ai_assisted: boolean;
  created_at?: string;
}

let client: SupabaseClient | null = null;

// Demo mode: when Supabase isn't configured, use the seed data in memory so the app can
// be previewed. Data resets when the server restarts. Production always uses Supabase.
export function demoMode(): boolean {
  return !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY;
}
const g = globalThis as unknown as { __demoReviews?: Review[] };
function demoStore(): Review[] {
  if (!g.__demoReviews) g.__demoReviews = (demoData as Review[]).map((r) => ({ ...r }));
  return g.__demoReviews;
}

// Server-only client. The service-role key never reaches the browser:
// all reads/writes go through API routes that check the signed session first.
function db(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });
  }
  return client;
}

export async function reviewsFor(employeeId?: string): Promise<Review[]> {
  if (demoMode()) {
    return demoStore()
      .filter((r) => !employeeId || r.employee_id === employeeId)
      .sort((a, b) => a.month.localeCompare(b.month));
  }
  let q = db().from("reviews").select("*").order("month", { ascending: true });
  if (employeeId) q = q.eq("employee_id", employeeId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Review[];
}

// One review per employee per month: saving again updates that month's review.
export async function saveReview(row: Review): Promise<Review> {
  if (demoMode()) {
    const store = demoStore();
    const i = store.findIndex((r) => r.employee_id === row.employee_id && r.month === row.month);
    if (i >= 0) store[i] = { ...store[i], ...row };
    else store.push(row);
    return row;
  }
  const { data, error } = await db().from("reviews").upsert(row, { onConflict: "employee_id,month" }).select().single();
  if (error) throw new Error(error.message);
  return data as Review;
}
