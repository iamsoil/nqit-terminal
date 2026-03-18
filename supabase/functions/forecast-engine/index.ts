import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createSupabaseClient } from "../_shared/supabase.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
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
    
    const forecasts = [];
    const symbols_list = symbols?.map((s: any) => s.symbol) ?? [];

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
        const closes = candles.map((c: any) => parseFloat(c.close));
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
      } catch (e) {
        console.error(`Error forecasting ${symbol}:`, e.message);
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

  } catch (error: any) {
    console.error("Error in forecast-engine:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
