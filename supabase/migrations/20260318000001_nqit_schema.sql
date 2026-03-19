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
    title TEXT NOT NULL,
    url TEXT UNIQUE,
    source TEXT NOT NULL,
    category TEXT,
    sector TEXT,
    summary TEXT,
    sentiment TEXT,
    impact_score INTEGER CHECK (impact_score >= 1 AND impact_score <= 5),
    published_at TIMESTAMPTZ,
    scraped_at TIMESTAMPTZ DEFAULT NOW(),
    -- Legacy fields for backward compatibility
    headline TEXT,
    timestamp TIMESTAMPTZ,
    companies TEXT[],
    CONSTRAINT unique_title_source UNIQUE (title, source)
);

CREATE INDEX idx_news_url ON news(url);
CREATE INDEX idx_news_source ON news(source);
CREATE INDEX idx_news_sector ON news(sector);
CREATE INDEX idx_news_scraped_at ON news(scraped_at);
CREATE INDEX idx_news_sentiment ON news(sentiment);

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
