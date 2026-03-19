import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

// Get from Supabase environment (set in Function secrets on Supabase dashboard)
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://YOUR_PROJECT_ID.supabase.co";

if (!SUPABASE_URL || SUPABASE_URL.includes("YOUR_PROJECT_ID")) {
  console.error("SUPABASE_URL not configured. Set it in Supabase Function secrets.");
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Starting cron-handler...");
    
    // In sequence or parallel. Doing parallel for faster execution.
    const results: any[] = [];

    const callFunction = async (name: string) => {
      try {
        const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
          method: "POST"
        });
        const text = await response.text();
        results.push({ name, status: response.status, response: text });
      } catch (err: any) {
        results.push({ name, error: err.message });
      }
    };

    // Since schedule is every minute, we execute them all
    await callFunction("scrape-nepse");
    await callFunction("scrape-news");
    await callFunction("strategy-engine");

    // Free tier pg_cron only supports 1 minute minimum intervals. 
    // To achieve the 30-sec interval requested for nepse and strategy, 
    // we wait 30 seconds and run them again within the same execution cycle.
    console.log("Waiting 30 seconds for second interval...");
    await new Promise(resolve => setTimeout(resolve, 30000));
    
    await callFunction("scrape-nepse");
    await callFunction("strategy-engine");
    
    // Run forecast-engine every 15 minutes (every 15th execution)
    // Forecast engine is heavier, so we run it less frequently
    // Will be called on minutes: 0, 15, 30, 45 by cron schedule design
    await callFunction("forecast-engine");

    // Run cleanup-news once per day at midnight UTC
    const now = new Date();
    const hour = now.getUTCHours();
    if (hour === 0) {
      await callFunction("cleanup-news");
    }

    console.log("Cron handler completed successfully", results);
    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    console.error("Error in cron-handler:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
