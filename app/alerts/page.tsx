"use client";

import { useState } from "react";
import { Header } from "@/components/terminal/Header";

export const dynamic = "force-dynamic";

interface Alert {
  id: string;
  symbol: string;
  condition: "above" | "below" | "range";
  threshold: number;
  createdAt: string;
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [newSymbol, setNewSymbol] = useState("");
  const [newCondition, setNewCondition] = useState<"above" | "below">("above");
  const [newThreshold, setNewThreshold] = useState("");

  const handleAddAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymbol || !newThreshold) return;

    const alert: Alert = {
      id: Math.random().toString(36).substr(2, 9),
      symbol: newSymbol.toUpperCase(),
      condition: newCondition,
      threshold: parseFloat(newThreshold),
      createdAt: new Date().toISOString()
    };

    setAlerts([...alerts, alert]);
    setNewSymbol("");
    setNewThreshold("");
  };

  const handleRemoveAlert = (id: string) => {
    setAlerts(alerts.filter(a => a.id !== id));
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-mono font-bold tracking-widest mb-6">ALERTS</h1>

          {/* Add Alert Form */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6 mb-6">
            <h2 className="text-lg font-mono font-bold mb-4">ADD ALERT</h2>
            <form onSubmit={handleAddAlert} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] text-zinc-500 font-mono tracking-widest block mb-2">SYMBOL</label>
                  <input
                    type="text"
                    value={newSymbol}
                    onChange={(e) => setNewSymbol(e.target.value)}
                    placeholder="NABIL"
                    className="w-full px-3 py-2 bg-[#0a0a0f] border border-[#1e1e3a] rounded text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 font-mono tracking-widest block mb-2">CONDITION</label>
                  <select
                    value={newCondition}
                    onChange={(e) => setNewCondition(e.target.value as "above" | "below")}
                    className="w-full px-3 py-2 bg-[#0a0a0f] border border-[#1e1e3a] rounded text-sm font-mono text-zinc-100 focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="above">ABOVE</option>
                    <option value="below">BELOW</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 font-mono tracking-widest block mb-2">THRESHOLD</label>
                  <input
                    type="number"
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(e.target.value)}
                    placeholder="1000"
                    step="0.01"
                    className="w-full px-3 py-2 bg-[#0a0a0f] border border-[#1e1e3a] rounded text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold tracking-widest rounded transition-colors"
                  >
                    ADD
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Active Alerts */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6">
            <h2 className="text-lg font-mono font-bold mb-4">ACTIVE ALERTS ({alerts.length})</h2>
            {alerts.length === 0 ? (
              <p className="text-zinc-500 font-mono text-xs">No alerts set. Create one above.</p>
            ) : (
              <div className="space-y-2">
                {alerts.map((alert) => (
                  <div key={alert.id} className="flex justify-between items-center p-3 bg-[#0a0a0f] border border-[#1e1e3a] rounded">
                    <div className="flex-1">
                      <span className="text-sm font-mono font-bold text-cyan-400">{alert.symbol}</span>
                      <span className="text-[10px] font-mono text-zinc-500 ml-3">
                        {alert.condition.toUpperCase()} {alert.threshold}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveAlert(alert.id)}
                      className="px-2 py-1 text-[10px] font-mono text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                    >
                      REMOVE
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
