-- =====================================================================
-- Migración 23: cambio de nombre de la marca (Travel Oaxaca -> Andanza)
-- Solo cambia textos que viven en la base de datos: plantillas de correo y la etiqueta
-- del origen "app". No cambia estructura ni identificadores. NO modifica migraciones viejas
-- (Flyway rechazaría arrancar si cambiara su contenido).
-- Si ya tienes un V23 en tu repo, renombra este archivo al siguiente número libre.
-- =====================================================================

UPDATE notificacion_plantilla
   SET asunto = REPLACE(asunto, 'Travel Oaxaca', 'Andanza'),
       cuerpo = REPLACE(cuerpo, 'Travel Oaxaca', 'Andanza')
 WHERE asunto LIKE '%Travel Oaxaca%' OR cuerpo LIKE '%Travel Oaxaca%';

UPDATE origen
   SET nombre = 'Andanza (app)'
 WHERE clave = 'app' AND nombre = 'Travel Oaxaca (app)';
