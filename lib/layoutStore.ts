"use client";

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type LayoutMode = 'default' | 'wide' | 'compact';

interface LayoutState {
  panelOrder: string[];
  layoutMode: LayoutMode;
  setPanelOrder: (order: string[]) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  resetLayout: () => void;
}

const DEFAULT_ORDER = ["1", "2", "3", "4", "5", "6"];

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      panelOrder: DEFAULT_ORDER,
      layoutMode: 'default',
      setPanelOrder: (order) => set({ panelOrder: order }),
      setLayoutMode: (mode) => set({ layoutMode: mode }),
      resetLayout: () => set({ panelOrder: DEFAULT_ORDER, layoutMode: 'default' }),
    }),
    {
      name: 'nqit-layout-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
