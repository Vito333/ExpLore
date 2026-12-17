ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash text,
  ADD COLUMN IF NOT EXISTS recovery_hash text,
  ADD COLUMN IF NOT EXISTS failed_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_until timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS users_nickname_lower_uq ON users (lower(nickname));
CREATE TABLE IF NOT EXISTS team_challenges_done (
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  challenge_id text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  completed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  points integer NOT NULL,
  PRIMARY KEY (team_id, challenge_id)
);
CREATE TABLE IF NOT EXISTS quiz_answers (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  poi_id       text NOT NULL REFERENCES pois(id),
  question_id  text NOT NULL,
  answer_index integer NOT NULL,
  answered_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, poi_id, question_id)
);