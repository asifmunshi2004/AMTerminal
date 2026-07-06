"use client";

import { useEffect, useState } from "react";
import { PriorityRule } from "@/lib/supabase";

const RULE_TYPE_LABELS: Record<PriorityRule["rule_type"], string> = {
  phone: "WhatsApp phone number",
  contact_name: "Contact name (either platform)",
  whatsapp_group: "WhatsApp group name",
  email_address: "Email address",
  email_domain: "Email domain",
};

export default function PriorityRulesManager() {
  const [rules, setRules] = useState<PriorityRule[]>([]);
  const [ruleType, setRuleType] = useState<PriorityRule["rule_type"]>("email_domain");
  const [value, setValue] = useState("");
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadRules() {
    const res = await fetch("/api/rules");
    const data = await res.json();
    setRules(data.rules || []);
    setLoading(false);
  }

  useEffect(() => {
    loadRules();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!value.trim()) return;

    const res = await fetch("/api/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rule_type: ruleType, value: value.trim(), label: label.trim() || null }),
    });

    if (res.ok) {
      setValue("");
      setLabel("");
      loadRules();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to add rule");
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/rules/${id}`, { method: "DELETE" });
    loadRules();
  }

  async function handleToggle(id: string, active: boolean) {
    await fetch(`/api/rules/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    loadRules();
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="font-display text-lg font-bold text-gold mb-1">Priority rules</h1>
      <p className="text-dim text-xs mb-6">
        Messages matching any active rule below get flagged priority and shown on the ticker tape.
      </p>

      <form onSubmit={handleAdd} className="border border-line bg-panel rounded p-4 mb-6">
        <div className="flex flex-col gap-3">
          <label className="text-xs text-dim">
            Rule type
            <select
              value={ruleType}
              onChange={(e) => setRuleType(e.target.value as PriorityRule["rule_type"])}
              className="w-full mt-1 bg-void border border-line rounded px-2 py-1.5 text-ink"
            >
              {Object.entries(RULE_TYPE_LABELS).map(([key, text]) => (
                <option key={key} value={key}>
                  {text}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-dim">
            Value
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={
                ruleType === "phone"
                  ? "+919876543210"
                  : ruleType === "email_domain"
                  ? "acme.com"
                  : ruleType === "email_address"
                  ? "someone@acme.com"
                  : ruleType === "whatsapp_group"
                  ? "Deal Team"
                  : "Jane Doe"
              }
              className="w-full mt-1 bg-void border border-line rounded px-2 py-1.5 text-ink"
            />
          </label>

          <label className="text-xs text-dim">
            Label (optional)
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Fund manager"
              className="w-full mt-1 bg-void border border-line rounded px-2 py-1.5 text-ink"
            />
          </label>

          {error && <p className="text-red-400 text-xs">{error}</p>}

          <button
            type="submit"
            className="bg-gold text-void font-semibold text-sm py-2 rounded hover:opacity-90 transition"
          >
            Add rule
          </button>
        </div>
      </form>

      {loading && <p className="text-dim text-sm">Loading rules…</p>}

      <div className="divide-y divide-line border border-line rounded overflow-hidden">
        {rules.length === 0 && !loading && (
          <p className="p-4 text-dim text-sm">No rules yet. Add one above to start flagging priority messages.</p>
        )}
        {rules.map((rule) => (
          <div key={rule.id} className="flex items-center gap-3 px-4 py-3 bg-panel/40">
            <span className="text-xs text-dim w-40 shrink-0">{RULE_TYPE_LABELS[rule.rule_type]}</span>
            <span className="text-ink text-sm flex-1 truncate">
              {rule.value}
              {rule.label && <span className="text-dim"> — {rule.label}</span>}
            </span>
            <button
              onClick={() => handleToggle(rule.id, !rule.active)}
              className={`text-xs px-2 py-1 rounded border ${
                rule.active ? "border-gold text-gold" : "border-line text-dim"
              }`}
            >
              {rule.active ? "active" : "paused"}
            </button>
            <button
              onClick={() => handleDelete(rule.id)}
              className="text-xs px-2 py-1 rounded border border-line text-dim hover:text-red-400 hover:border-red-400"
            >
              remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
