"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/terminal/Header";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface Position {
  id: string;
  symbol: string;
  quantity: number;
  avg_price: number;
}

export default function PortfolioPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [newSymbol, setNewSymbol] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [newPrice, setNewPrice] = useState("");

  useEffect(() => {
    fetchPositions();
  }, []);

  const fetchPositions = async () => {
    const { data } = await supabase
      .from("portfolio_positions")
      .select("*")
      .limit(20);

    if (data) {
      setPositions(data as Position[]);
      const value = data.reduce((sum: number, pos: Position) => sum + (pos.quantity * pos.avg_price), 0);
      setTotalValue(value);
    }
  };

  const handleAddPosition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymbol || !newQuantity || !newPrice) return;

    const { data, error } = await supabase
      .from("portfolio_positions")
      .insert([
        {
          user_id: "demo_user",
          symbol: newSymbol.toUpperCase(),
          quantity: parseFloat(newQuantity),
          avg_price: parseFloat(newPrice)
        }
      ])
      .select();

    if (!error && data) {
      setPositions([...positions, data[0] as Position]);
      setNewSymbol("");
      setNewQuantity("");
      setNewPrice("");
      fetchPositions();
    }
  };

  const handleRemovePosition = async (id: string) => {
    const { error } = await supabase
      .from("portfolio_positions")
      .delete()
      .eq("id", id);

    if (!error) {
      setPositions(positions.filter(p => p.id !== id));
      fetchPositions();
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-mono font-bold tracking-widest mb-6">PORTFOLIO</h1>

          {/* Portfolio Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4">
              <p className="text-[10px] text-zinc-500 font-mono mb-1">TOTAL VALUE</p>
              <p className="text-2xl font-mono font-bold text-cyan-400">₹{totalValue.toFixed(2)}</p>
            </div>
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4">
              <p className="text-[10px] text-zinc-500 font-mono mb-1">POSITIONS</p>
              <p className="text-2xl font-mono font-bold text-cyan-400">{positions.length}</p>
            </div>
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4">
              <p className="text-[10px] text-zinc-500 font-mono mb-1">DAILY CHANGE</p>
              <p className="text-2xl font-mono font-bold text-emerald-400">+2.4%</p>
            </div>
          </div>

          {/* Add Position Form */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6 mb-6">
            <h2 className="text-lg font-mono font-bold mb-4">ADD POSITION</h2>
            <form onSubmit={handleAddPosition} className="grid grid-cols-1 md:grid-cols-5 gap-3">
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
                <label className="text-[10px] text-zinc-500 font-mono tracking-widest block mb-2">QUANTITY</label>
                <input
                  type="number"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  placeholder="100"
                  className="w-full px-3 py-2 bg-[#0a0a0f] border border-[#1e1e3a] rounded text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
                />
              </div>
              <div>
                <label className="text-[10px] text-zinc-500 font-mono tracking-widest block mb-2">AVG PRICE</label>
                <input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="1200.50"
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
            </form>
          </div>

          {/* Positions Table */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6">
            <h2 className="text-lg font-mono font-bold mb-4">POSITIONS</h2>
            {positions.length === 0 ? (
              <p className="text-zinc-500 font-mono text-xs">No positions yet. Add one above to get started.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] font-mono">
                  <thead>
                    <tr className="border-b border-[#1e1e3a]">
                      <th className="text-left py-2 px-3 text-zinc-500">SYMBOL</th>
                      <th className="text-right py-2 px-3 text-zinc-500">QTY</th>
                      <th className="text-right py-2 px-3 text-zinc-500">AVG PRICE</th>
                      <th className="text-right py-2 px-3 text-zinc-500">VALUE</th>
                      <th className="text-center py-2 px-3 text-zinc-500">ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((pos) => (
                      <tr key={pos.id} className="border-b border-[#1e1e3a] hover:bg-[#0a0a0f]">
                        <td className="py-2 px-3 text-cyan-400 font-bold">{pos.symbol}</td>
                        <td className="text-right py-2 px-3">{pos.quantity}</td>
                        <td className="text-right py-2 px-3">₹{pos.avg_price.toFixed(2)}</td>
                        <td className="text-right py-2 px-3 text-emerald-400">₹{(pos.quantity * pos.avg_price).toFixed(2)}</td>
                        <td className="text-center py-2 px-3">
                          <button
                            onClick={() => handleRemovePosition(pos.id)}
                            className="text-rose-400 hover:text-rose-300 transition-colors"
                          >
                            REMOVE
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
