"use client";

import { useEffect, useState } from "react";
import { supabase, Message } from "@/lib/supabase";
import TickerTape from "./TickerTape";

type Filter = "all" | "priority" | "whatsapp" | "email";

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function MessageFeed() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadInitial() {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .order("occurred_at", { ascending: false })
        .limit(200);
      setMessages(data || []);
      setLoading(false);
    }
    loadInitial();

    const channel = supabase
      .channel("messages-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          setMessages((prev) => [payload.new as Message, ...prev].slice(0, 300));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const priorityMessages = messages.filter((m) => m.is_priority);
  const visible = messages.filter((m) => {
    if (filter === "priority") return m.is_priority;
    if (filter === "whatsapp") return m.source === "whatsapp";
    if (filter === "email") return m.source === "email";
    return true;
  });

  return (
    <div>
      <TickerTape messages={priorityMessages} />

      <div className="flex gap-2 px-4 py-3 border-b border-line">
        {(["all", "priority", "whatsapp", "email"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1 rounded border ${
              filter === f
                ? "border-gold text-gold"
                : "border-line text-dim hover:text-ink hover:border-ink"
            }`}
          >
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="divide-y divide-line">
        {loading && <div className="p-4 text-dim text-sm">Loading feed…</div>}
        {!loading && visible.length === 0 && (
          <div className="p-6 text-dim text-sm">
            Nothing here yet. Once your listener service is running and connected, messages will appear live.
          </div>
        )}
        {visible.map((m) => (
          <div
            key={m.id}
            className={`px-4 py-3 flex gap-3 ${m.is_priority ? "border-l-2 border-gold bg-panel/60" : ""}`}
          >
            <span
              className={`text-xs font-semibold shrink-0 w-8 ${
                m.source === "whatsapp" ? "text-whatsapp" : "text-email"
              }`}
            >
              {m.source === "whatsapp" ? "WA" : "EM"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-ink text-sm font-medium truncate">
                  {m.sender_name || m.sender_id}
                </span>
                {m.group_name && (
                  <span className="text-dim text-xs">in {m.group_name}</span>
                )}
                {m.subject && (
                  <span className="text-dim text-xs truncate">{m.subject}</span>
                )}
                <span className="text-dim text-xs ml-auto">{timeAgo(m.occurred_at)}</span>
              </div>
              <p className="text-dim text-sm mt-0.5 line-clamp-2">{m.body}</p>
              {m.is_priority && m.matched_rule && (
                <p className="text-gold text-xs mt-1">★ {m.matched_rule}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
