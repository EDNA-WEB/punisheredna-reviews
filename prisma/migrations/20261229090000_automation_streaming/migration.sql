CREATE TABLE IF NOT EXISTS "KfJob" (job text PRIMARY KEY, attempt timestamptz NOT NULL, success timestamptz, status text NOT NULL, detail text NOT NULL);
CREATE TABLE IF NOT EXISTS "KfOffers" (movie text NOT NULL REFERENCES "Movie"(id) ON DELETE CASCADE, region text NOT NULL, checked timestamptz NOT NULL, offers jsonb NOT NULL, added jsonb NOT NULL, PRIMARY KEY(movie,region));
CREATE INDEX IF NOT EXISTS kfoffers_region ON "KfOffers"(region,checked);
CREATE TABLE IF NOT EXISTS "KfFollow" (reader text NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, movie text NOT NULL REFERENCES "Movie"(id) ON DELETE CASCADE, region text NOT NULL, since timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(reader,movie,region));
CREATE INDEX IF NOT EXISTS kffollow_movie ON "KfFollow"(movie,region);
