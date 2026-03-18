"use client";

import { useState } from "react";
import { Header } from "@/components/terminal/Header";

export const dynamic = "force-dynamic";

export default function WaitlistPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });

      if (response.ok) {
        setStatus("success");
        setEmail("");
        setTimeout(() => setStatus("idle"), 3000);
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-mono font-bold tracking-widest mb-2">WAITLIST</h1>
            <p className="text-zinc-400 font-mono text-sm">Be the first to access Nepal&apos;s quantitative investment platform.</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6">
            <div className="mb-4">
              <label className="text-[10px] text-zinc-500 font-mono tracking-widest block mb-2">EMAIL</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-3 py-2 bg-[#0a0a0f] border border-[#1e1e3a] rounded text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
              />
            </div>

            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-zinc-700 text-white font-mono text-sm font-bold tracking-widest rounded transition-colors"
            >
              {status === "loading" ? "JOINING..." : status === "success" ? "✓ ADDED" : "JOIN WAITLIST"}
            </button>

            {status === "success" && (
              <p className="text-[10px] text-emerald-400 font-mono mt-3 text-center">Email added successfully!</p>
            )}
            {status === "error" && (
              <p className="text-[10px] text-rose-400 font-mono mt-3 text-center">Error. Please try again.</p>
            )}
          </form>

          <p className="text-center text-[10px] text-zinc-500 font-mono mt-6">
            Coming Q2 2026
          </p>
        </div>
      </main>
    </div>
  );
}
