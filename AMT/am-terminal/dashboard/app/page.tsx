import Link from "next/link";
import MessageFeed from "@/components/MessageFeed";

export default function HomePage() {
  return (
    <main className="min-h-screen max-w-3xl mx-auto border-x border-line">
      <header className="flex items-center justify-between px-4 py-3 border-b border-line">
        <div>
          <h1 className="font-display text-lg font-bold text-gold tracking-wide">AM TERMINAL</h1>
          <p className="text-dim text-xs">Priority feed — WhatsApp &amp; Email</p>
        </div>
        <Link
          href="/priorities"
          className="text-xs px-3 py-1.5 rounded border border-line text-dim hover:text-gold hover:border-gold transition"
        >
          Manage priorities
        </Link>
      </header>

      <MessageFeed />
    </main>
  );
}
