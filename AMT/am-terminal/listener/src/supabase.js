const { createClient } = require("@supabase/supabase-js");

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
}

// Service-role key: this key bypasses Row Level Security, so it must only
// ever be used server-side (here, and in the dashboard's API routes).
// Never ship it to the browser.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Insert a message, ignoring duplicates (same source + external_id).
 */
async function saveMessage(message) {
  const { error } = await supabase
    .from("messages")
    .upsert(
      {
        source: message.source,
        sender_id: message.senderId,
        sender_name: message.senderName || null,
        group_name: message.groupName || null,
        subject: message.subject || null,
        body: message.body,
        is_priority: message.isPriority,
        matched_rule: message.matchedRule || null,
        external_id: message.externalId,
        occurred_at: message.occurredAt || new Date().toISOString(),
      },
      { onConflict: "source,external_id", ignoreDuplicates: true }
    );

  if (error) {
    console.error(`[supabase] failed to save ${message.source} message:`, error.message);
  }
}

/**
 * Pull the current set of active priority rules.
 */
async function fetchPriorityRules() {
  const { data, error } = await supabase
    .from("priority_rules")
    .select("*")
    .eq("active", true);

  if (error) {
    console.error("[supabase] failed to fetch priority rules:", error.message);
    return [];
  }
  return data;
}

module.exports = { supabase, saveMessage, fetchPriorityRules };
