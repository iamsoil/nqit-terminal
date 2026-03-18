-- Prices Table
CREATE TABLE prices (
    symbol TEXT,
    timestamp TIMESTAMPTZ,
    open NUMERIC(18,4),
    high NUMERIC(18,4),
    low NUMERIC(18,4),
    close NUMERIC(18,4),
    volume BIGINT,
    is_market_open BOOLEAN,
    PRIMARY KEY (symbol, timestamp)
);

-- News Table
CREATE TABLE news (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    headline TEXT,
    source TEXT,
    url TEXT,
    timestamp TIMESTAMPTZ,
    sentiment NUMERIC(4,3),
    companies TEXT[],
    impact_score NUMERIC(4,3)
);

-- Forecasts Table
CREATE TABLE forecasts (
    symbol TEXT,
    timestamp TIMESTAMPTZ,
    forecast NUMERIC(18,4),
    upper_bound NUMERIC(18,4),
    lower_bound NUMERIC(18,4),
    PRIMARY KEY (symbol, timestamp)
);

-- Signals Table
CREATE TABLE signals (
    symbol TEXT,
    timestamp TIMESTAMPTZ,
    signal_type TEXT,
    confidence NUMERIC(4,3),
    details JSONB,
    PRIMARY KEY (symbol, timestamp, signal_type)
);

-- Fundamentals Table
CREATE TABLE fundamentals (
    symbol TEXT PRIMARY KEY,
    eps NUMERIC(18,4),
    pe NUMERIC(18,4),
    pb NUMERIC(18,4),
    sector TEXT,
    market_cap NUMERIC(18,4),
    updated_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_prices_sym_ts ON prices(symbol, timestamp);
CREATE INDEX idx_forecasts_sym_ts ON forecasts(symbol, timestamp);
CREATE INDEX idx_signals_sym_ts ON signals(symbol, timestamp);
CREATE INDEX idx_news_timestamp ON news(timestamp);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE prices;
ALTER PUBLICATION supabase_realtime ADD TABLE news;
ALTER PUBLICATION supabase_realtime ADD TABLE forecasts;
ALTER PUBLICATION supabase_realtime ADD TABLE signals;
