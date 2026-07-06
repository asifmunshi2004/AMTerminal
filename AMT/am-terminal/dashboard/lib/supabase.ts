import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// This client uses the public anon key. Row Level Security policies in
// schema.sql only grant it SELECT access - it can never write data.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Message = {
  id: string;
  source: "whatsapp" | "email";
  sender_id: string;
  sender_name: string | null;
  group_name: string | null;
  subject: string | null;
  body: string;
  is_priority: boolean;
  matched_rule: string | null;
  occurred_at: string;
};

export type PriorityRule = {
  id: string;
  rule_type: "phone" | "contact_name" | "whatsapp_group" | "email_address" | "email_domain";
  value: string;
  label: string | null;
  active: boolean;
  created_at: string;
};
