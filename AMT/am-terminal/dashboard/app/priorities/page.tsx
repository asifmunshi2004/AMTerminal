import PriorityRulesManager from "@/components/PriorityRulesManager";
import Link from "next/link";

export default function PrioritiesPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-line px-4 py-3 flex items-center justify-between">
        <Link href="/" className="font-display text-gold font-bold tracking-wide text-sm">
          ← AM TERMINAL
        </Link>
      </header>
      <PriorityRulesManager />
    </main>
  );
}
