-- Add unique constraint to news table on url column to support upsert
ALTER TABLE news ADD CONSTRAINT news_url_unique UNIQUE (url);
