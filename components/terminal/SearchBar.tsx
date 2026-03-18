"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { NEPSE_SYMBOLS } from "@/lib/constants";
import { useRouter, useSearchParams } from "next/navigation";

export function SearchBar() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredSymbols = NEPSE_SYMBOLS.filter((symbol) =>
    symbol.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSelect = (symbol: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('symbol', symbol);
    router.push(`?${params.toString()}`);
    setQuery("");
    setIsOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div className="relative w-full max-w-[280px]">
      <div className="relative flex items-center">
        <Search size={14} className="absolute left-3 text-zinc-500" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search symbol... (/)"
          className="w-full bg-[#0f0f17] border border-[#1e1e3a] rounded py-1 pl-9 pr-3 text-xs text-zinc-200 focus:outline-none focus:border-cyan-500/50 transition-colors placeholder:text-zinc-600"
        />
      </div>

      {isOpen && query && filteredSymbols.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 w-full mt-1 bg-[#0f0f1a] border border-[#1e1e3a] rounded shadow-xl z-50 overflow-hidden"
        >
          {filteredSymbols.map((symbol) => (
            <button
              key={symbol}
              onClick={() => handleSelect(symbol)}
              className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors border-b border-[#1e1e3a]/50 last:border-0"
            >
              <span className="font-mono font-bold">{symbol}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
