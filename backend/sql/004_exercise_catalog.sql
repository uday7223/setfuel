-- Global exercise catalog (English-only metadata, relative media paths).
-- Full URLs are constructed at read time via EXERCISE_MEDIA_BASE_URL so media
-- can move between GitHub Raw, Cloudflare R2, or S3 with zero row updates.

CREATE TABLE IF NOT EXISTS exercise_catalog (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  body_part TEXT NOT NULL DEFAULT '',
  equipment TEXT NOT NULL DEFAULT '',
  target_muscle TEXT NOT NULL DEFAULT '',
  muscle_group TEXT NOT NULL DEFAULT '',
  secondary_muscles TEXT[] NOT NULL DEFAULT '{}'::text[],
  instructions TEXT[] NOT NULL DEFAULT '{}'::text[],
  image_path TEXT NOT NULL DEFAULT '',
  gif_path TEXT NOT NULL DEFAULT '',
  attribution TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exercise_catalog_name_lower
  ON exercise_catalog (LOWER(name));

CREATE INDEX IF NOT EXISTS idx_exercise_catalog_body_part
  ON exercise_catalog (body_part);

CREATE INDEX IF NOT EXISTS idx_exercise_catalog_equipment
  ON exercise_catalog (equipment);

CREATE INDEX IF NOT EXISTS idx_exercise_catalog_target
  ON exercise_catalog (target_muscle);
