-- =====================================================================
-- Migración 26: reseñas con estrellas y fotos de visitantes para LUGARES.
-- Solo agrega tablas, vista y triggers nuevos. No modifica ninguna tabla existente
-- (las reseñas de negocios, los comentarios y la cola de moderación siguen igual).
-- Las fotos usan la tabla medio (subida y confirmación ya existentes): nacen con
-- moderacion = 'pendiente' y solo se muestran cuando el equipo las aprueba.
-- =====================================================================

CREATE TABLE resena_lugar (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lugar_id       uuid NOT NULL REFERENCES lugar(id),
  usuario_id     uuid NOT NULL REFERENCES usuario(id),
  calificacion   smallint NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
  titulo         text CHECK (titulo IS NULL OR length(titulo) <= 80),
  texto          text CHECK (texto IS NULL OR length(texto) <= 2000),
  fecha_visita   date,
  idioma_codigo  text REFERENCES idioma(codigo),
  estado         text NOT NULL DEFAULT 'pendiente'
                 CHECK (estado IN ('pendiente','publicada','rechazada','oculta')),
  moderada_por   uuid REFERENCES usuario(id),
  auto_moderada  boolean NOT NULL DEFAULT false,
  creado_en      timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  eliminado_en   timestamptz,
  CHECK (estado = 'pendiente' OR moderada_por IS NOT NULL OR auto_moderada),
  CHECK (fecha_visita IS NULL OR fecha_visita <= current_date + 1)
);
CREATE UNIQUE INDEX uq_resena_lugar_usuario ON resena_lugar (lugar_id, usuario_id) WHERE eliminado_en IS NULL;
CREATE INDEX idx_resena_lugar_publicas ON resena_lugar (lugar_id, estado, creado_en DESC) WHERE eliminado_en IS NULL;
CREATE INDEX idx_resena_lugar_pendiente ON resena_lugar (creado_en) WHERE estado = 'pendiente' AND eliminado_en IS NULL;
CREATE INDEX idx_resena_lugar_usuario ON resena_lugar (usuario_id);
COMMENT ON TABLE resena_lugar IS 'Reseña de un turista sobre un lugar (una por persona y lugar). Se publica tras revisión del equipo, o al instante si la configuración resenas_lugar_publicar_directo es 1 y pasa el filtro.';

CREATE TABLE resena_lugar_medio (
  resena_lugar_id uuid NOT NULL REFERENCES resena_lugar(id) ON DELETE CASCADE,
  medio_id        uuid NOT NULL REFERENCES medio(id),
  orden           integer NOT NULL DEFAULT 0,
  creado_en       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (resena_lugar_id, medio_id)
);
CREATE UNIQUE INDEX uq_resena_lugar_medio_medio ON resena_lugar_medio (medio_id);

CREATE OR REPLACE FUNCTION fn_resena_lugar_medio_limite() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM medio WHERE id = NEW.medio_id AND tipo = 'imagen') THEN
    RAISE EXCEPTION 'Las reseñas solo admiten imágenes' USING ERRCODE = 'check_violation';
  END IF;
  IF (SELECT count(*) FROM resena_lugar_medio WHERE resena_lugar_id = NEW.resena_lugar_id) >= fotos_max_resena() THEN
    RAISE EXCEPTION 'Una reseña admite máximo % fotos', fotos_max_resena() USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_resena_lugar_medio_limite BEFORE INSERT ON resena_lugar_medio
  FOR EACH ROW EXECUTE FUNCTION fn_resena_lugar_medio_limite();

-- Fotos que un visitante sube al lugar sin escribir reseña.
CREATE TABLE lugar_foto_usuario (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lugar_id     uuid NOT NULL REFERENCES lugar(id),
  usuario_id   uuid NOT NULL REFERENCES usuario(id),
  medio_id     uuid NOT NULL UNIQUE REFERENCES medio(id),
  creado_en    timestamptz NOT NULL DEFAULT now(),
  eliminado_en timestamptz
);
CREATE INDEX idx_lugar_foto_usuario_lugar ON lugar_foto_usuario (lugar_id, creado_en DESC) WHERE eliminado_en IS NULL;
CREATE INDEX idx_lugar_foto_usuario_usuario ON lugar_foto_usuario (usuario_id, creado_en DESC);
COMMENT ON TABLE lugar_foto_usuario IS 'Foto de un visitante sobre un lugar. Se muestra solo cuando medio.moderacion = aprobado. Las fotos oficiales siguen en lugar_medio.';

CREATE VIEW resena_lugar_visible AS
  SELECT * FROM resena_lugar WHERE estado = 'publicada' AND eliminado_en IS NULL;
