-- Un giocatore non può ricevere due volte punti per lo stesso motivo
CREATE UNIQUE INDEX IF NOT EXISTS score_events_user_reason_uq
  ON score_events (user_id, reason);
