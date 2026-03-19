"use client";

import React from 'react';
import { useLayoutStore, LayoutMode } from '../lib/layoutStore';
import { 
  Grid, 
  Maximize2 as Wide, 
  LayoutGrid as Compact, 
  RotateCcw
} from 'lucide-react';

const MODES: { id: LayoutMode, icon: React.ReactNode, description: string }[] = [
  { id: 'default', icon: <Grid size={14} />, description: 'Default Grid (2x3)' },
  { id: 'wide', icon: <Wide size={14} />, description: 'Wide Layout (1x3)' },
  { id: 'compact', icon: <Compact size={14} />, description: 'Compact Grid (3x3)' },
];

export function LayoutSwitcher() {
  const { layoutMode, setLayoutMode, resetLayout } = useLayoutStore();

  return (
    <div className="flex items-center space-x-1 border-x border-[#1e1e3a] px-3 mx-2">
      {MODES.map((mode) => (
        <button
          key={mode.id}
          onClick={() => setLayoutMode(mode.id)}
          title={mode.description}
          className={`
            p-1.5 rounded transition-all duration-200 hover:bg-zinc-800 flex items-center justify-center
            ${layoutMode === mode.id ? 'text-cyan-400 bg-zinc-800' : 'text-zinc-500'}
          `}
        >
          {mode.icon}
        </button>
      ))}
      <button
        onClick={resetLayout}
        title="Reset Layout"
        className="p-1.5 rounded transition-all duration-200 hover:bg-zinc-800 flex items-center justify-center text-zinc-500"
      >
        <RotateCcw size={14} />
      </button>
    </div>
  );
}

