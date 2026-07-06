import "server-only";
import { createClient } from "@supabase/supabase-js";

// SERVICE ROLE KEY - bypasses Row Level Security. This file must only ever
// be imported from server-side code (API routes / server components),
// never from a "use client" component or the browser bundle.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
