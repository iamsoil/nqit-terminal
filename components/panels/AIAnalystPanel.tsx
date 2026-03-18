"use client";

import { useState } from "react";

interface Commentary {
  id: string;
  trigger: "PRICE ALERT" | "NEWS SPIKE" | "SIGNAL CHANGE" | "MARKET OPEN";
  timestamp: string;
  text: string;
  confidence: "LOW" | "MEDIUM" | "HIGH";
}

export function AIAnalystPanel() {
  const [history, setHistory] = useState<Commentary[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getConfidenceColor = (conf: string) => {
    switch (conf) {
      case "HIGH": return "text-[#00ff88]";
      case "MEDIUM": return "text-[#ffaa00]";
      case "LOW": return "text-[#ff3366]";
      default: return "text-zinc-400";
    }
  };

  const getTriggerColor = (trigger: string) => {
    switch (trigger) {
      case "PRICE ALERT": return "text-[#00d4ff] bg-[#00d4ff]/10 border-[#00d4ff]/30";
      case "NEWS SPIKE": return "text-[#ffaa00] bg-[#ffaa00]/10 border-[#ffaa00]/30";
      case "SIGNAL CHANGE": return "text-[#00ff88] bg-[#00ff88]/10 border-[#00ff88]/30";
      case "MARKET OPEN": return "text-[#bb86fc] bg-[#bb86fc]/10 border-[#bb86fc]/30";
      default: return "text-zinc-400 bg-zinc-800 border-zinc-600";
    }
  };

  const refreshAnalysis = async () => {
    setAnalyzing(true);
    setError(null);

    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      setError("API Key missing. Set NEXT_PUBLIC_GEMINI_API_KEY in .env");
      setAnalyzing(false);
      return;
    }

    const context = "You are a Nepal stock market analyst. Based on: NEPSE index at 2847.32 (+0.44%), top gainer SCB (+3.38%), market sentiment BULLISH (+0.28), NABIL showing BEARISH trend with RSI 42.10. Provide a 3-4 sentence market commentary for a quant trader. Be specific, data-driven, concise. No fluff.";

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: context }] }],
          generationConfig: {
            temperature: 0.2, // Low variance for quant style
            maxOutputTokens: 150,
          }
        })
      });

      if (!response.ok) {
        throw new Error("Failed to fetch from Gemini API");
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text || "No analysis generated.";

      const newAnalysis: Commentary = {
        id: Date.now().toString(),
        trigger: "PRICE ALERT", // Mock trigger for manual refresh
        timestamp: new Date().toISOString(),
        text: generatedText.trim().replace(/\\n/g, " "),
        confidence: "HIGH", // Mock confidence for now
      };

      setHistory(prev => [newAnalysis, ...prev].slice(0, 5));
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error("An error occurred");
      setError(error.message || "An error occurred");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-2 relative">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pulseDot {
          0%, 100% { opacity: 0.2; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        .dot-1 { animation: pulseDot 1.4s infinite ease-in-out both; }
        .dot-2 { animation: pulseDot 1.4s infinite ease-in-out both 0.2s; }
        .dot-3 { animation: pulseDot 1.4s infinite ease-in-out both 0.4s; }
      `}} />

      {/* Header */}
      <div className="flex justify-between items-center border-b border-[#1e1e3a] pb-2">
        <div className="text-[10px] text-zinc-500 font-mono tracking-widest font-bold">CURRENT ANALYSIS</div>
        <div className="px-1.5 py-0.5 rounded border border-[#00d4ff]/50 bg-[#00d4ff]/10 flex items-center shadow-[0_0_8px_rgba(0,212,255,0.2)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00d4ff] mr-1.5 animate-pulse"></span>
          <span className="text-[9px] font-mono text-[#00d4ff] tracking-widest font-bold">GEMINI AI</span>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="text-[10px] font-mono text-[#ff3366] bg-[#ff3366]/10 p-2 rounded border border-[#ff3366]/30">
          {error}
        </div>
      )}

      {/* Commentary History */}
      <div className="flex-1 overflow-y-auto space-y-3 scrollbar-thin scrollbar-thumb-[#1e1e3a] scrollbar-track-transparent pr-1">
        {history.map((item, index) => (
          <div 
            key={item.id} 
            className={`flex flex-col p-3 rounded border transition-colors ${index === 0 ? 'bg-[#0f0f1a] border-[#1e1e3a]' : 'bg-[#0a0a0f] border-[#1e1e3a]/40 opacity-70'}`}
          >
            {/* Metadata Row */}
            <div className="flex justify-between items-center mb-2">
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${getTriggerColor(item.trigger)}`}>
                {item.trigger}
              </span>
              <div className="flex space-x-3 items-center">
                 <span className="text-[9px] font-mono text-zinc-500">
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                 </span>
                 <span className={`text-[9px] font-mono font-bold ${getConfidenceColor(item.confidence)}`}>
                    {item.confidence} CONFIDENCE
                 </span>
              </div>
            </div>

            {/* Commentary Body */}
            <p className={`text-sm font-sans leading-relaxed ${index === 0 ? 'text-zinc-100' : 'text-zinc-300'}`}>
              {item.text}
            </p>
          </div>
        ))}
      </div>

      {/* Acton Area */}
      <div className="pt-2 border-t border-[#1e1e3a]">
        <button
          onClick={refreshAnalysis}
          disabled={analyzing}
          className="w-full relative flex items-center justify-center py-2 bg-[#1e1e3a] hover:bg-[#2a2a4a] text-zinc-200 text-xs font-mono rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed group overflow-hidden"
        >
          {analyzing ? (
            <div className="flex items-center space-x-1">
              <span className="text-[#00d4ff]">ANALYZING</span>
              <span className="w-1 h-1 bg-[#00d4ff] rounded-full dot-1"></span>
              <span className="w-1 h-1 bg-[#00d4ff] rounded-full dot-2"></span>
              <span className="w-1 h-1 bg-[#00d4ff] rounded-full dot-3"></span>
            </div>
          ) : (
            <span className="group-hover:text-cyan-400 transition-colors">REFRESH ANALYSIS</span>
          )}
          {/* Subtle glow effect on hover */}
          <div className="absolute inset-0 border border-cyan-500/0 group-hover:border-cyan-500/30 rounded transition-all pointer-events-none"></div>
        </button>
      </div>
    </div>
  );
}
