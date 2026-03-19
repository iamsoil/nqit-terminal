/// <reference lib="deno.ns" />
/// <reference lib="deno.unstable" />

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

// Import utility functions (these would be imported from Deno modules or bundled)
// For this implementation, we're using inline versions

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface Signal {
  symbol: string;
  sector: string;
  signal: "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL";
  score: number;
  confidence: number;
  indicators: Record<string, unknown>;
  sector_signal: string;
  market_signal: string;
  ai_comment: string;
  price: number;
  change: number;
}

// Simplified indicator calculation for Deno runtime
function calculateRSI(closes: number[], period = 14): number {
  if (closes.length < period + 1) return 50;

  let gains = 0,
    losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }

  const avgGain = gains / period;
  const avgLoss = losses / period;

  if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function calculateMA(closes: number[], period: number): number {
  if (closes.length < period) return closes[closes.length - 1];
  return closes.slice(-period).reduce((a, b) => a + b, 0) / period;
}

function calculateEMA(closes: number[], period: number): number {
  if (closes.length < period) return closes[closes.length - 1];

  const multiplier = 2 / (period + 1);
  let ema = closes.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < closes.length; i++) {
    ema = closes[i] * multiplier + ema * (1 - multiplier);
  }

  return ema;
}

function calculateDetermineTrend(
  ma20: number,
  ma50: number,
  ma200: number
): "bullish" | "bearish" | "neutral" {
  if (ma20 > ma50 && ma50 > ma200) return "bullish";
  if (ma20 < ma50 && ma50 < ma200) return "bearish";
  return "neutral";
}

function scoreTechnical(rsi: number, trend: string): number {
  let score = 50;
  if (rsi < 30) score += Math.min(20, (30 - rsi) / 1.5);
  else if (rsi > 70) score -= Math.min(20, (rsi - 70) / 1.5);
  if (trend === "bullish") score += 15;
  else if (trend === "bearish") score -= 15;
  return Math.max(0, Math.min(100, score));
}

function scoreSignal(technicalScore: number): "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL" {
  if (technicalScore >= 85) return "STRONG BUY";
  if (technicalScore >= 70) return "BUY";
  if (technicalScore >= 50) return "HOLD";
  if (technicalScore >= 30) return "SELL";
  return "STRONG SELL";
}

async function generateSignals() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase credentials");
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Fetch latest prices for all symbols
  const { data: priceData, error: priceError } = await supabase
    .from("prices")
    .select("*")
    .order("timestamp", { ascending: false })
    .limit(1000);

  if (priceError) {
    console.error("Price fetch error:", priceError);
    throw priceError;
  }

  // Group by symbol
  const symbolMap = new Map<string, Array<{ timestamp: string; close: number; high: number; low: number }>>();

  for (const price of priceData || []) {
    if (!symbolMap.has(price.symbol)) {
      symbolMap.set(price.symbol, []);
    }
    symbolMap.get(price.symbol)!.push({
      timestamp: price.timestamp,
      close: price.close,
      high: price.high,
      low: price.low,
    });
  }

  const signals: Signal[] = [];

  // Process each symbol
  for (const [symbol, prices] of symbolMap.entries()) {
    try {
      if (prices.length < 200) continue; // Need minimum data

      // Sort by timestamp ascending
      prices.sort((a: typeof prices[0], b: typeof prices[0]) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

      const closes = prices.map((p) => p.close);
      const highs = prices.map((p) => p.high);
      const lows = prices.map((p) => p.low);

      // Calculate indicators
      const rsi = calculateRSI(closes);
      const ma20 = calculateMA(closes, 20);
      const ma50 = calculateMA(closes, 50);
      const ma200 = calculateMA(closes, 200);
      const ema9 = calculateEMA(closes, 9);
      const ema21 = calculateEMA(closes, 21);
      const trend = calculateDetermineTrend(ma20, ma50, ma200);

      // Score
      const technicalScore = scoreTechnical(rsi, trend);
      const signal = scoreSignal(technicalScore);
      const confidence = 0.6 + Math.abs(technicalScore - 50) / 200;

      const currentPrice = closes[closes.length - 1];
      const change = ((currentPrice - closes[closes.length - 20]) / closes[closes.length - 20]) * 100;

      signals.push({
        symbol,
        sector: "general", // Would be fetched from actual sector mapping
        signal,
        score: technicalScore,
        confidence,
        indicators: {
          rsi,
          ma20,
          ma50,
          ma200,
          ema9,
          ema21,
          trend,
        },
        sector_signal: trend === "bullish" ? "Sector Bullish" : "Sector Bearish",
        market_signal: "Market Neutral",
        ai_comment: "Signal generated from technical analysis",
        price: currentPrice,
        change,
      });

      console.log(
        `Generated signal for ${symbol}: ${signal} (score: ${technicalScore.toFixed(2)})`
      );
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`Error processing ${symbol}:`, errorMsg);
    }
  }

  // Insert signals into Supabase
  if (signals.length > 0) {
    const { error: insertError } = await supabase.from("signals").insert(signals);

    if (insertError) {
      console.error("Signal insert error:", insertError);
      throw insertError;
    }

    console.log(`Inserted ${signals.length} signals`);
  }

  return {
    total_signals: signals.length,
    signals: signals.slice(0, 10), // Return top 10 for display
    timestamp: new Date().toISOString(),
  };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const result = await generateSignals();
    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Signal generation error:", errorMessage);

    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
