CREATE TABLE IF NOT EXISTS teams (
  id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname   text NOT NULL,
  team_id    uuid REFERENCES teams(id),
  consent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pois (
  id       text PRIMARY KEY,
  name     text NOT NULL,
  location geography(Point, 4326) NOT NULL,
  radius_m integer NOT NULL
);
CREATE INDEX IF NOT EXISTS pois_location_gist ON pois USING gist (location);

CREATE TABLE IF NOT EXISTS processed_ops (
  device_id   text NOT NULL,
  seq         integer NOT NULL,
  user_id     uuid REFERENCES users(id),
  type        text NOT NULL,
  outcome     text NOT NULL,
  reason      text,
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_id, seq)
);

CREATE TABLE IF NOT EXISTS visits (
  user_id    uuid NOT NULL REFERENCES users(id),
  poi_id     text NOT NULL REFERENCES pois(id),
  visited_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, poi_id)
);

CREATE TABLE IF NOT EXISTS score_events (
  id         bigserial PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id),
  reason     text NOT NULL,
  points     integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
