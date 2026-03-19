"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type LayoutType = "default" | "multi-chart" | "news-focused";
export type WatchlistGroup = "banks" | "insurance" | "hydro" | "others";

export interface WorkspaceState {
  layoutType: LayoutType;
  selectedSymbol: string;
  activeWatchlistGroup: WatchlistGroup;
  panelVisibility: {
    marketOverview: boolean;
    chart: boolean;
    forecast: boolean;
    news: boolean;
  };
}

interface WorkspaceContextType {
  workspace: WorkspaceState;
  setLayoutType: (layout: LayoutType) => void;
  setSelectedSymbol: (symbol: string) => void;
  setActiveWatchlistGroup: (group: WatchlistGroup) => void;
  setPanelVisibility: (visibility: Partial<WorkspaceState["panelVisibility"]>) => void;
  saveWorkspace: () => void;
  loadWorkspace: () => void;
  resetWorkspace: () => void;
}

const defaultWorkspace: WorkspaceState = {
  layoutType: "default",
  selectedSymbol: "NABIL",
  activeWatchlistGroup: "banks",
  panelVisibility: {
    marketOverview: true,
    chart: true,
    forecast: true,
    news: true,
  },
};

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceState>(defaultWorkspace);
  const [isHydrated, setIsHydrated] = useState(false);

  // Initialize from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("nqit_workspace_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setWorkspace({ ...defaultWorkspace, ...parsed });
      } catch (e) {
        console.error("Failed to load workspace:", e);
      }
    }
    setIsHydrated(true);
  }, []);

  // Auto-save to localStorage
  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem("nqit_workspace_v1", JSON.stringify(workspace));
    }
  }, [workspace, isHydrated]);

  const setLayoutType = (layoutType: LayoutType) => {
    setWorkspace(prev => ({ ...prev, layoutType }));
  };

  const setSelectedSymbol = (selectedSymbol: string) => {
    setWorkspace(prev => ({ ...prev, selectedSymbol }));
  };

  const setActiveWatchlistGroup = (activeWatchlistGroup: WatchlistGroup) => {
    setWorkspace(prev => ({ ...prev, activeWatchlistGroup }));
  };

  const setPanelVisibility = (visibility: Partial<WorkspaceState["panelVisibility"]>) => {
    setWorkspace(prev => ({
      ...prev,
      panelVisibility: { ...prev.panelVisibility, ...visibility },
    }));
  };

  const saveWorkspace = () => {
    localStorage.setItem("nqit_workspace_v1", JSON.stringify(workspace));
  };

  const loadWorkspace = () => {
    const saved = localStorage.getItem("nqit_workspace_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setWorkspace({ ...defaultWorkspace, ...parsed });
      } catch (e) {
        console.error("Failed to load workspace:", e);
      }
    }
  };

  const resetWorkspace = () => {
    setWorkspace(defaultWorkspace);
    localStorage.removeItem("nqit_workspace_v1");
  };

  if (!isHydrated) {
    return <>{children}</>;
  }

  return (
    <WorkspaceContext.Provider value={{ workspace, setLayoutType, setSelectedSymbol, setActiveWatchlistGroup, setPanelVisibility, saveWorkspace, loadWorkspace, resetWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return context;
}
