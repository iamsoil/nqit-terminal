-- Signals Table (Advanced Signal Engine)
CREATE TABLE IF NOT EXISTS signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol TEXT NOT NULL,
    sector TEXT NOT NULL,
    signal TEXT NOT NULL CHECK (signal IN ('STRONG BUY', 'BUY', 'HOLD', 'SELL', 'STRONG SELL')),
    score FLOAT NOT NULL CHECK (score >= 0 AND score <= 100),
    confidence FLOAT NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    indicators JSONB NOT NULL,
    sector_signal TEXT,
    market_signal TEXT,
    ai_comment TEXT,
    price FLOAT,
    change FLOAT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS signals_symbol_idx ON signals(symbol);
CREATE INDEX IF NOT EXISTS signals_created_idx ON signals(created_at DESC);
CREATE INDEX IF NOT EXISTS signals_sector_idx ON signals(sector);
CREATE INDEX IF NOT EXISTS signals_score_idx ON signals(score DESC);

-- Alerts Extended Table (for triggered alerts)
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol TEXT NOT NULL,
    alert_type TEXT NOT NULL,
    condition TEXT NOT NULL,
    value FLOAT,
    triggered_at TIMESTAMPTZ DEFAULT NOW(),
    seen BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS alerts_symbol_idx ON alerts(symbol);
CREATE INDEX IF NOT EXISTS alerts_triggered_idx ON alerts(triggered_at DESC);
CREATE INDEX IF NOT EXISTS alerts_seen_idx ON alerts(seen);
