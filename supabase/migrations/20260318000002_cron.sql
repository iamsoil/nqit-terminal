-- Enable the HTTP extension (often pg_net is available or http)
-- CREATE EXTENSION IF NOT EXISTS pg_net;

-- Note: Ensure pg_cron and pg_net are enabled via Database -> Extensions in your Supabase dashboard.

-- IMPORTANT: Replace YOUR_SUPABASE_URL and YOUR_SERVICE_ROLE_KEY with your actual values
-- DO NOT COMMIT REAL CREDENTIALS
-- Use Supabase Dashboard > SQL Editor to set credentials

SELECT cron.schedule(
    'nqit-cron-handler', -- job name
    '* * * * *',         -- run every minute
    $$
        select net.http_post(
            url:='https://YOUR_SUPABASE_PROJECT_ID.supabase.co/functions/v1/cron-handler',
            headers:='{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY"}'::jsonb
        )
    $$
);
