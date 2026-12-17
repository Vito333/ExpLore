-- Accesso con password, codice di recupero e blocco dopo troppi errori.
-- Si puo' rieseguire senza danni (IF NOT EXISTS).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash   text,
  ADD COLUMN IF NOT EXISTS recovery_hash   text,
  ADD COLUMN IF NOT EXISTS failed_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_until    timestamptz;

-- Nickname unico senza distinguere maiuscole e minuscole ("Anna" = "anna").
-- Serve per far scattare l'errore 23505 nella registrazione.
CREATE UNIQUE INDEX IF NOT EXISTS users_nickname_lower_uq
  ON users (lower(nickname));