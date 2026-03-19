"use client";

import React, { useState, useEffect } from "react";
import { useLayoutStore } from "@/lib/layoutStore";
import { GridPanel } from "../terminal/GridPanel";
import { MarketOverviewPanel } from "../panels/MarketOverviewPanel";
import { ChartPanel } from "../panels/ChartPanel";
import { NewsSentimentPanel } from "../panels/NewsSentimentPanel";
import { StrategySignalsPanel } from "../panels/StrategySignalsPanel";
import { AIAnalystPanel } from "../panels/AIAnalystPanel";
import { ForecastPanel } from "../panels/ForecastPanel";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";

const PANEL_METADATA = [
  { id: "1", title: "Market Overview", component: <MarketOverviewPanel /> },
  { id: "2", title: "Chart + Technicals", component: <ChartPanel /> },
  { id: "3", title: "Forecast", component: <ForecastPanel /> },
  { id: "4", title: "News + Sentiment", component: <NewsSentimentPanel /> },
  { id: "5", title: "AI Analyst", component: <AIAnalystPanel /> },
  { id: "6", title: "Strategy Signals", component: <StrategySignalsPanel /> },
];

export function DashboardGrid() {
  const { panelOrder, setPanelOrder, layoutMode } = useLayoutStore();
  const [isClient, setIsClient] = useState(false);
  const [focusedPanel, setFocusedPanel] = useState<string | null>(null);

  useEffect(() => {
    setIsClient(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "6") {
        setFocusedPanel(e.key);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = panelOrder.indexOf(active.id as string);
      const newIndex = panelOrder.indexOf(over.id as string);
      setPanelOrder(arrayMove(panelOrder, oldIndex, newIndex));
    }
  };

  if (!isClient) return null;

  return (
    <div className="flex-1 overflow-auto bg-[#07070b]">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={panelOrder}
          strategy={rectSortingStrategy}
        >
          <div
            className={cn(
              "grid gap-3 p-3 auto-rows-[minmax(280px,1fr)] transition-all duration-500 ease-in-out",
              layoutMode === 'wide'
                ? "grid-cols-1 h-[calc(100vh-80px)]"
                : layoutMode === 'compact'
                ? "grid-cols-3 h-[calc(100vh-80px)]"
                : "grid-cols-2 h-[calc(100vh-80px)]"
            )}
          >
            {panelOrder.map((id) => {
              const panel = PANEL_METADATA.find((p) => p.id === id);
              if (!panel) return null;

              return (
                <GridPanel
                  key={id}
                  id={parseInt(id)}
                  title={panel.title}
                  isFocused={focusedPanel === id}
                >
                  {panel.component}
                </GridPanel>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

