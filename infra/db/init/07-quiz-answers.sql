CREATE TABLE IF NOT EXISTS quiz_answers (
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  poi_id       text NOT NULL REFERENCES pois(id),
  question_id  text NOT NULL,
  answer_index integer NOT NULL,
  answered_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, poi_id, question_id)
);