-- Nuestra Historia: contenido familiar. No modifica cuentas ni sesiones.
CREATE TABLE IF NOT EXISTS family_people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(trim(full_name)) BETWEEN 2 AND 120),
  birth_date date,
  death_date date,
  notes text,
  created_by_account_id uuid REFERENCES family_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT family_people_dates_valid CHECK (death_date IS NULL OR birth_date IS NULL OR death_date >= birth_date)
);
CREATE INDEX IF NOT EXISTS family_people_name_idx ON family_people (lower(full_name));

CREATE TABLE IF NOT EXISTS family_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES family_people(id) ON DELETE CASCADE,
  related_person_id uuid NOT NULL REFERENCES family_people(id) ON DELETE CASCADE,
  relationship_type text NOT NULL CHECK (relationship_type IN ('parent','child','spouse','sibling')),
  created_by_account_id uuid REFERENCES family_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (person_id <> related_person_id),
  UNIQUE (person_id, related_person_id, relationship_type)
);
CREATE INDEX IF NOT EXISTS family_relationships_person_idx ON family_relationships(person_id);
CREATE INDEX IF NOT EXISTS family_relationships_related_idx ON family_relationships(related_person_id);

CREATE TABLE IF NOT EXISTS family_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  body text NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 20000),
  event_date date,
  author_account_id uuid REFERENCES family_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS family_stories_created_idx ON family_stories(created_at DESC);

CREATE TABLE IF NOT EXISTS family_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  description text,
  event_date date NOT NULL,
  event_type text NOT NULL DEFAULT 'other' CHECK (event_type IN ('birthday','anniversary','memorial','other')),
  created_by_account_id uuid REFERENCES family_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS family_events_date_idx ON family_events(event_date);

-- Las fotos se registran aquí; los archivos se almacenarán en un bucket privado de Supabase Storage.
CREATE TABLE IF NOT EXISTS family_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  description text,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size integer NOT NULL CHECK (file_size BETWEEN 1 AND 10485760),
  uploaded_by_account_id uuid REFERENCES family_accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS family_photos_created_idx ON family_photos(created_at DESC);

-- El contenido se consulta exclusivamente a través de la API privada de la aplicación.
-- El backend usa la conexión PostgreSQL del servidor; no se concede acceso directo al cliente.
ALTER TABLE family_people ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_photos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE family_people, family_relationships, family_stories, family_events, family_photos FROM anon, authenticated;
