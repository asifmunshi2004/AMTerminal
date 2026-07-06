"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      const data = await res.json();
      setError(data.error || "Login failed");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center">
      <form onSubmit={handleSubmit} className="w-80 border border-line bg-panel p-6 rounded">
        <h1 className="font-display text-xl font-bold text-gold mb-1 tracking-wide">AM TERMINAL</h1>
        <p className="text-dim text-xs mb-4">Enter your passcode to continue</p>
        <input
          type="password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          autoFocus
          className="w-full bg-void border border-line rounded px-3 py-2 text-ink outline-none focus:border-gold"
          placeholder="passcode"
        />
        {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
        <button
          type="submit"
          className="w-full mt-4 bg-gold text-void font-semibold py-2 rounded hover:opacity-90 transition"
        >
          Enter
        </button>
      </form>
    </main>
  );
}
