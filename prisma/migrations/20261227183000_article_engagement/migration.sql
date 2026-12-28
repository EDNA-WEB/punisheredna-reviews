CREATE TABLE IF NOT EXISTS "ArticleEngagement" (
 "id" TEXT PRIMARY KEY, "article" TEXT NOT NULL, "reader" TEXT NOT NULL,
 "dims" JSONB NOT NULL, "opened" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "seen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "seconds" INTEGER NOT NULL DEFAULT 0, "depth" INTEGER NOT NULL DEFAULT 0, "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "ArticleEngagement_opened_idx" ON "ArticleEngagement"("opened");
CREATE INDEX IF NOT EXISTS "ArticleEngagement_article_opened_idx" ON "ArticleEngagement"("article","opened");
