-- 사이트 방문자: 날짜별 익명 해시 1행. 원본 방문자 ID·IP는 저장하지 않는다.
CREATE TABLE IF NOT EXISTS site_visits (
  day TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  first_seen TEXT NOT NULL,
  PRIMARY KEY (day, visitor_hash)
);

CREATE INDEX IF NOT EXISTS idx_site_visits_day
  ON site_visits (day);

CREATE INDEX IF NOT EXISTS idx_site_visits_visitor
  ON site_visits (visitor_hash);
