-- ============================================================
-- SECUREHUB — Schema SQL para Supabase
-- Ejecuta este script en: supabase.com → SQL Editor → New query
-- ============================================================

-- ============================================================
-- TABLA: users
-- Almacena los usuarios de la aplicación con contraseña
-- hasheada (bcrypt). NO usa Supabase Auth, gestión propia.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.users (
  id            BIGSERIAL PRIMARY KEY,
  first_name    TEXT        NOT NULL,
  last_name     TEXT        NOT NULL,
  birthdate     DATE        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  phone         TEXT        NOT NULL,
  username      TEXT        NOT NULL UNIQUE,
  password      TEXT        NOT NULL,   -- hash bcrypt
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLA: agenda
-- Pendientes / tareas de cada usuario
-- ============================================================
CREATE TABLE IF NOT EXISTS public.agenda (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT      NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title       TEXT        NOT NULL,
  description TEXT,
  date        DATE        NOT NULL,
  completed   BOOLEAN     DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Índice para filtrar por usuario y fecha eficientemente
CREATE INDEX IF NOT EXISTS idx_agenda_user_date ON public.agenda(user_id, date);

-- ============================================================
-- TABLA: passwords
-- Gestor de contraseñas con cifrado AES aplicado en el backend
-- ============================================================
CREATE TABLE IF NOT EXISTS public.passwords (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT  NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name            TEXT    NOT NULL,
  link            TEXT,
  encrypted_pass  TEXT    NOT NULL,   -- cifrado AES-256 desde el backend
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- FUNCIÓN + TRIGGER: actualiza updated_at automáticamente
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_agenda_updated_at
  BEFORE UPDATE ON public.agenda
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_passwords_updated_at
  BEFORE UPDATE ON public.passwords
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- El backend usa service_role key que omite RLS,
-- pero es buena práctica activarlo igual.
-- ============================================================
ALTER TABLE public.users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passwords ENABLE ROW LEVEL SECURITY;

-- Con service_role key desde el backend, RLS se omite automáticamente.
-- Si en el futuro usas la anon key desde el cliente, agrega políticas aquí.
