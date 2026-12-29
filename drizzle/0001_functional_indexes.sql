-- Разрешённый raw SQL миграции: функциональные jsonb-индексы и CHECK.
CREATE INDEX IF NOT EXISTS listings_tire_diameter_idx ON listings ((attrs->>'tire_diameter')) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS listings_tire_season_idx ON listings ((attrs->>'season')) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS listings_tire_width_idx ON listings ((attrs->>'tire_width')) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS listings_disc_pcd_idx ON listings ((attrs->>'pcd')) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS listings_part_type_idx ON listings ((attrs->>'part_type')) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS listings_vacancy_schedule_idx ON listings ((attrs->>'schedule')) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS listings_vacancy_salary_from_idx ON listings (((attrs->>'salary_from')::numeric)) WHERE status = 'active' AND attrs->>'salary_from' ~ '^[0-9]+([.][0-9]+)?$';
ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_price_nonnegative;
ALTER TABLE listings ADD CONSTRAINT listings_price_nonnegative CHECK (price_byn IS NULL OR price_byn >= 0);
ALTER TABLE ratings DROP CONSTRAINT IF EXISTS ratings_value_range;
ALTER TABLE ratings ADD CONSTRAINT ratings_value_range CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_price_group_range;
ALTER TABLE categories ADD CONSTRAINT categories_price_group_range CHECK (price_group IS NULL OR price_group BETWEEN 1 AND 3);
ALTER TABLE banners ADD COLUMN IF NOT EXISTS active_slot banner_slot GENERATED ALWAYS AS (CASE WHEN is_active THEN slot ELSE NULL END) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS banners_one_active_slot ON banners(active_slot) WHERE active_slot IS NOT NULL;
