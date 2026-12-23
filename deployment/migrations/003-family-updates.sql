
-- Nuestra Historia: módulo de actualizaciones familiares.
-- No modifica las tablas existentes.

CREATE TABLE IF NOT EXISTS family_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL
    CHECK (length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL
    CHECK (length(trim(body)) BETWEEN 1 AND 20000),
  created_by_account_id uuid
    REFERENCES family_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS family_updates_created_idx
  ON family_updates(created_at DESC);

ALTER TABLE family_updates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE family_updates FROM anon, authenticated;
