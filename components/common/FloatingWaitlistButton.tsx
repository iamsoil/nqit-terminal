"use client";

import { useRouter } from "next/navigation";

export function FloatingWaitlistButton() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push("/waitlist")}
      className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-[100] px-5 py-3 md:px-6 md:py-4 rounded-full font-mono font-bold text-[11px] md:text-xs tracking-widest bg-[#00ff88] text-[#0a0a0f] hover:bg-[#00dd77] transition-colors duration-300 animate-pulse-green shadow-lg hover:shadow-xl"
      aria-label="Join Waitlist"
    >
      JOIN WAITLIST
    </button>
  );
}
