-- Enable the HTTP extension (often pg_net is available or http)
-- CREATE EXTENSION IF NOT EXISTS pg_net;

-- Note: Ensure pg_cron and pg_net are enabled via Database -> Extensions in your Supabase dashboard.

SELECT cron.schedule(
    'nqit-cron-handler', -- job name
    '* * * * *',         -- run every minute
    $$
        select net.http_post(
            url:='https://mvlfsznamywmkhpaqrbk.supabase.co/functions/v1/cron-handler',
            headers:='{"Authorization": "Bearer sb_publishable_9NNlYaUNxBksXinBTKLFuw_vpuHYWWE"}'::jsonb
        )
    $$
);
