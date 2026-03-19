"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripHorizontal } from "lucide-react";

interface GridPanelProps {
  id: number;
  title: string;
  isFocused: boolean;
  className?: string;
  children?: ReactNode;
}

export function GridPanel({ id, title, isFocused, className, children }: GridPanelProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col h-full w-full border border-[#1e1e3a] bg-[#11111f] animate-all duration-300 overflow-hidden rounded-lg",
        isFocused ? "border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.15)] shadow-cyan-900/10" : "hover:border-zinc-700",
        isDragging ? "z-50 opacity-50 ring-2 ring-cyan-500 shadow-xl" : "",
        className
      )}
    >
      <div 
        {...attributes}
        {...listeners}
        className="group flex items-center justify-between px-3 py-2 border-b border-[#1e1e3a] bg-[#0a0a0f]/50 cursor-grab active:cursor-grabbing hover:bg-zinc-900/50 transition-colors draggable-handle flex-shrink-0"
      >
        <div className="flex items-center gap-2">
          <GripHorizontal size={14} className="text-zinc-600 group-hover:text-cyan-500 transition-colors" />
          <h2 className="font-mono text-[11px] font-semibold text-zinc-400 group-hover:text-zinc-200 uppercase tracking-widest leading-none drop-shadow-sm transition-colors">{title}</h2>
        </div>
        <div className="flex items-center space-x-2">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-500"></span>
          </span>
          <span className="text-[9px] font-mono text-cyan-500/80 font-bold tracking-[0.2em] leading-none uppercase">RT</span>
        </div>
      </div>
      <div className="flex-1 p-3 overflow-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent min-h-0">
        {children}
      </div>
    </div>
  );
}

