import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("priority_rules")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rules: data });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { rule_type, value, label } = body;

  if (!rule_type || !value) {
    return NextResponse.json({ error: "rule_type and value are required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("priority_rules")
    .insert({ rule_type, value, label: label || null })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rule: data });
}
