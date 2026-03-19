/// <reference lib="deno.ns" />
/// <reference lib="deno.unstable" />
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createSupabaseClient } from "../_shared/supabase.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Starting forecast-engine...");
    
    const supabase = createSupabaseClient(req);

    // Get latest 120 candles for each symbol
    const { data: symbols, error: symbolsError } = await supabase
      .from('prices')
      .select('symbol')
      .distinct();

    if (symbolsError) throw symbolsError;
    
    const forecasts: Array<{ symbol: string; timestamp: string; forecast: number; upper_bound: number; lower_bound: number }> = [];
    const symbols_list: string[] = (symbols?.map((s: Record<string, unknown>) => s.symbol as string) ?? []);

    for (const symbol of symbols_list) {
      try {
        const { data: candles, error: candlesError } = await supabase
          .from('prices')
          .select('timestamp, close')
          .eq('symbol', symbol)
          .order('timestamp', { ascending: true })
          .limit(120);

        if (candlesError || !candles || candles.length < 30) continue;

        // Simple linear regression for 5-day forecast
        const closes = candles.map((c: Record<string, unknown>) => parseFloat(c.close as string));
        const n = closes.length;
        const x = Array.from({ length: n }, (_, i) => i);
        
        const sumX = x.reduce((a, b) => a + b, 0);
        const sumY = closes.reduce((a, b) => a + b, 0);
        const sumXY = x.reduce((sum, xi, i) => sum + xi * closes[i], 0);
        const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;

        const lastClose = closes[n - 1];
        const forecast = intercept + slope * (n + 5);
        const upperBound = forecast * 1.05;
        const lowerBound = forecast * 0.95;

        forecasts.push({
          symbol,
          timestamp: new Date().toISOString(),
          forecast: Number(forecast.toFixed(2)),
          upper_bound: Number(upperBound.toFixed(2)),
          lower_bound: Number(lowerBound.toFixed(2))
        });
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error(`Error forecasting ${symbol}:`, errorMsg);
      }
    }

    if (forecasts.length > 0) {
      const { error: insertError } = await supabase
        .from('forecasts')
        .upsert(forecasts, { onConflict: 'symbol,timestamp' });

      if (insertError) throw insertError;

      console.log(`Broadcast to forecast_live...`);
      const channel = supabase.channel('forecast_live');
      await channel.send({
        type: 'broadcast',
        event: 'forecast_update',
        payload: { forecasts }
      });
    }

    return new Response(JSON.stringify({ success: true, count: forecasts.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("Error in forecast-engine:", errorMsg);
    return new Response(JSON.stringify({ error: errorMsg }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
