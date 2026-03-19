"use client";

import { useRef, useState, useEffect } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";

export function WorkspaceMenu() {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { saveWorkspace, loadWorkspace, resetWorkspace } = useWorkspace();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showMenu]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="px-2.5 py-1.5 text-xs font-mono font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50 rounded transition-colors"
        title="Workspace menu (Ctrl+K for command palette)"
      >
        WS
      </button>

      {showMenu && (
        <div className="absolute right-0 mt-1 w-40 bg-[#0b0b12] border border-zinc-800 rounded shadow-xl overflow-hidden z-50">
          <button
            onClick={() => {
              saveWorkspace();
              setShowMenu(false);
            }}
            className="w-full px-3 py-2 text-left text-xs text-zinc-300 hover:bg-cyan-500/10 hover:text-cyan-400 font-mono transition-colors border-b border-zinc-800"
          >
            💾 Save Workspace
          </button>
          <button
            onClick={() => {
              loadWorkspace();
              setShowMenu(false);
            }}
            className="w-full px-3 py-2 text-left text-xs text-zinc-300 hover:bg-cyan-500/10 hover:text-cyan-400 font-mono transition-colors border-b border-zinc-800"
          >
            📂 Load Workspace
          </button>
          <button
            onClick={() => {
              resetWorkspace();
              setShowMenu(false);
            }}
            className="w-full px-3 py-2 text-left text-xs text-zinc-300 hover:bg-rose-500/10 hover:text-rose-400 font-mono transition-colors"
          >
            🔄 Reset Workspace
          </button>
        </div>
      )}
    </div>
  );
}
