"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { cn } from "@/lib/utils";

interface CommandAction {
  id: string;
  label: string;
  category: string;
  handler: () => void;
  icon?: string;
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const { setLayoutType, setSelectedSymbol, saveWorkspace, loadWorkspace, resetWorkspace } = useWorkspace();
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: CommandAction[] = [
    // Navigation
    { id: "go-terminal", label: "Go to Terminal", category: "Navigate", handler: () => { router.push("/terminal"); setIsOpen(false); } },
    { id: "go-watchlist", label: "Go to Watchlist", category: "Navigate", handler: () => { router.push("/watchlist"); setIsOpen(false); } },
    { id: "go-portfolio", label: "Go to Portfolio", category: "Navigate", handler: () => { router.push("/portfolio"); setIsOpen(false); } },
    { id: "go-events", label: "Go to Events", category: "Navigate", handler: () => { router.push("/events"); setIsOpen(false); } },
    { id: "go-alerts", label: "Go to Alerts", category: "Navigate", handler: () => { router.push("/alerts"); setIsOpen(false); } },

    // Layout
    { id: "layout-default", label: "Switch layout: Default", category: "Layout", handler: () => { setLayoutType("default"); setIsOpen(false); } },
    { id: "layout-multi", label: "Switch layout: Multi-chart", category: "Layout", handler: () => { setLayoutType("multi-chart"); setIsOpen(false); } },
    { id: "layout-news", label: "Switch layout: News-focused", category: "Layout", handler: () => { setLayoutType("news-focused"); setIsOpen(false); } },

    // Symbol
    { id: "symbol-nabil", label: "Set symbol: NABIL", category: "Symbol", handler: () => { setSelectedSymbol("NABIL"); setIsOpen(false); } },
    { id: "symbol-ntc", label: "Set symbol: NTC", category: "Symbol", handler: () => { setSelectedSymbol("NTC"); setIsOpen(false); } },
    { id: "symbol-scb", label: "Set symbol: SCB", category: "Symbol", handler: () => { setSelectedSymbol("SCB"); setIsOpen(false); } },
    { id: "symbol-gbime", label: "Set symbol: GBIME", category: "Symbol", handler: () => { setSelectedSymbol("GBIME"); setIsOpen(false); } },
    { id: "symbol-hbl", label: "Set symbol: HBL", category: "Symbol", handler: () => { setSelectedSymbol("HBL"); setIsOpen(false); } },

    // Workspace
    { id: "workspace-save", label: "Workspace: Save", category: "Workspace", handler: () => { saveWorkspace(); setIsOpen(false); } },
    { id: "workspace-load", label: "Workspace: Load", category: "Workspace", handler: () => { loadWorkspace(); setIsOpen(false); } },
    { id: "workspace-reset", label: "Workspace: Reset", category: "Workspace", handler: () => { resetWorkspace(); setIsOpen(false); } },
  ];

  const filtered = commands.filter(cmd =>
    cmd.label.toLowerCase().includes(searchInput.toLowerCase()) ||
    cmd.category.toLowerCase().includes(searchInput.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K on macOS, Ctrl+K on others
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(true);
        setSearchInput("");
        setSelectedIndex(0);
      }

      if (isOpen) {
        if (e.key === "Escape") {
          setIsOpen(false);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedIndex(prev => (prev + 1) % filtered.length);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedIndex(prev => (prev - 1 + filtered.length) % filtered.length);
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (filtered[selectedIndex]) {
            filtered[selectedIndex].handler();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, filtered]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filtered.length]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-20">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
      />

      {/* Command Palette Panel */}
      <div className="relative w-full max-w-2xl mx-4 bg-[#0b0b12] border border-zinc-800 rounded-lg shadow-2xl overflow-hidden">
        {/* Search Input */}
        <div className="border-b border-zinc-800 bg-[#0a0a0f]/50 px-4 py-3">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search commands or symbols..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setSelectedIndex(0);
            }}
            className="w-full bg-transparent text-zinc-200 placeholder-zinc-600 outline-none font-mono text-sm"
          />
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-zinc-500 text-sm">
              No commands found
            </div>
          ) : (
            <div className="divide-y divide-zinc-800">
              {filtered.map((cmd, idx) => (
                <button
                  key={cmd.id}
                  onClick={() => {
                    cmd.handler();
                  }}
                  className={cn(
                    "w-full px-4 py-3 text-left flex items-center justify-between hover:bg-zinc-900/50 transition-colors",
                    idx === selectedIndex && "bg-cyan-500/10 border-l-2 border-cyan-500"
                  )}
                >
                  <div>
                    <p className="text-sm text-zinc-200 font-mono">{cmd.label}</p>
                    <p className="text-xs text-zinc-600">{cmd.category}</p>
                  </div>
                  {idx === selectedIndex && <div className="text-cyan-500 text-xs font-bold">⏎</div>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-800 bg-[#0a0a0f]/30 px-4 py-2 flex justify-end gap-2 text-xs text-zinc-600">
          <span>↑↓ Navigate • Enter Select • Esc Exit</span>
        </div>
      </div>
    </div>
  );
}
