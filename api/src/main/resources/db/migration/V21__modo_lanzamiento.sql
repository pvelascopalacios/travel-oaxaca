-- Modo lanzamiento: mientras está encendido, todo negocio se trata como mínimo como Pro
-- (promociones, estadísticas y límites de Pro). No cambia el plan registrado de nadie.
-- Se enciende o apaga en el panel (Configuración > Lanzamiento). Fecha de fin opcional (AAAA-MM-DD).
INSERT INTO configuracion (clave, tipo, valor, minimo, maximo, descripcion) VALUES
 ('modo_lanzamiento', 'booleano', 'false', NULL, NULL,
  'Lanzamiento: todos los negocios tienen las funciones del plan Pro sin pagar. No cambia el plan registrado de cada negocio. Apágalo cuando empiecen los cobros.'),
 ('modo_lanzamiento_fin', 'texto', '""', NULL, NULL,
  'Fecha en que termina el lanzamiento, como AAAA-MM-DD (ej. 2027-03-31). Vacío = sigue hasta que apagues el interruptor. Si la fecha no es válida, se ignora.')
ON CONFLICT (clave) DO NOTHING;

-- Fecha de fin (null si no hay o no es válida).
CREATE OR REPLACE FUNCTION lanzamiento_hasta() RETURNS date
LANGUAGE plpgsql STABLE AS $$
DECLARE t text;
BEGIN
  SELECT valor #>> '{}' INTO t FROM configuracion WHERE clave = 'modo_lanzamiento_fin';
  IF t IS NULL OR t !~ '^\d{4}-\d{2}-\d{2}$' THEN RETURN NULL; END IF;
  RETURN to_date(t, 'YYYY-MM-DD');
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END $$;

-- ¿Está vigente el lanzamiento hoy (hora de México)?
CREATE OR REPLACE FUNCTION lanzamiento_activo() RETURNS boolean
LANGUAGE plpgsql STABLE AS $$
DECLARE v_on boolean; v_fin date;
BEGIN
  SELECT (valor #>> '{}') = 'true' INTO v_on FROM configuracion WHERE clave = 'modo_lanzamiento';
  IF NOT COALESCE(v_on, false) THEN RETURN false; END IF;
  v_fin := lanzamiento_hasta();
  RETURN v_fin IS NULL OR (now() AT TIME ZONE 'America/Mexico_City')::date <= v_fin;
END $$;

-- El plan que rige para permisos y límites: el del negocio, o Pro si el lanzamiento está vigente y su plan es menor.
CREATE OR REPLACE FUNCTION plan_efectivo(p_negocio uuid) RETURNS plan
LANGUAGE plpgsql STABLE AS $$
DECLARE v plan; pro plan;
BEGIN
  v := plan_vigente(p_negocio);
  IF lanzamiento_activo() THEN
    SELECT * INTO pro FROM plan WHERE clave = 'pro';
    IF pro.id IS NOT NULL AND (v.id IS NULL OR v.orden < pro.orden) THEN
      RETURN pro;
    END IF;
  END IF;
  RETURN v;
END $$;

-- Los tres disparadores de respaldo usan el plan efectivo (mismo cuerpo que en V7, solo cambia la función).
CREATE OR REPLACE FUNCTION fn_promocion_plan() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE p plan;
BEGIN
  IF NEW.estado IN ('en_revision','activa')
     AND (TG_OP = 'INSERT' OR OLD.estado NOT IN ('en_revision','activa')) THEN
    p := plan_efectivo(NEW.negocio_id);
    IF NOT p.permite_promociones THEN
      RAISE EXCEPTION 'El plan % no permite promociones', p.clave USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION fn_limite_fotos_plan() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE p plan; v_tipo text; n integer;
BEGIN
  SELECT tipo INTO v_tipo FROM medio WHERE id = NEW.medio_id;
  IF v_tipo IS DISTINCT FROM 'imagen' THEN RETURN NEW; END IF;
  p := plan_efectivo(NEW.negocio_id);
  IF p.id IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO n FROM negocio_medio nm JOIN medio m ON m.id = nm.medio_id
  WHERE nm.negocio_id = NEW.negocio_id AND m.tipo = 'imagen' AND m.eliminado_en IS NULL;
  IF n >= p.limite_fotos THEN
    RAISE EXCEPTION 'El plan % admite máximo % fotos', p.clave, p.limite_fotos USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION fn_limite_ofertas_plan() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE p plan; n integer;
BEGIN
  p := plan_efectivo(NEW.negocio_id);
  IF p.id IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO n FROM oferta
  WHERE negocio_id = NEW.negocio_id AND eliminado_en IS NULL AND estado <> 'archivada';
  IF n >= p.limite_ofertas THEN
    RAISE EXCEPTION 'El plan % admite máximo % ofertas', p.clave, p.limite_ofertas USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
