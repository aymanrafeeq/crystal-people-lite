import { createClient, SupabaseClient } from "@supabase/supabase-js";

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

// Server-only client. The service-role key never reaches the browser:
// all reads/writes go through API routes that check the signed session first.
export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

export async function reviewsFor(employeeId?: string): Promise<Review[]> {
  let q = db().from("reviews").select("*").order("month", { ascending: true });
  if (employeeId) q = q.eq("employee_id", employeeId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Review[];
}
