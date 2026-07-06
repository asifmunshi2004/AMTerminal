"use client";

import { Message } from "@/lib/supabase";

export default function TickerTape({ messages }: { messages: Message[] }) {
  if (messages.length === 0) {
    return (
      <div className="border-y border-line bg-panel py-2 px-4 text-dim text-xs">
        No priority messages yet — set some priority rules to populate the tape.
      </div>
    );
  }

  const items = messages.slice(0, 20);
  const track = [...items, ...items]; // duplicate for seamless loop

  return (
    <div className="border-y border-line bg-panel overflow-hidden whitespace-nowrap py-2">
      <div className="inline-flex animate-marquee">
        {track.map((m, i) => (
          <span key={`${m.id}-${i}`} className="mx-6 text-xs">
            <span className="text-gold font-semibold">
              {m.source === "whatsapp" ? "WA" : "EM"}
            </span>{" "}
            <span className="text-dim">{m.sender_name || m.sender_id}</span>{" "}
            <span className="text-ink">
              {(m.subject || m.body || "").slice(0, 60)}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
