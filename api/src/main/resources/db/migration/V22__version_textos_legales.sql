-- =====================================================================
-- Migración 22: versión vigente de los textos legales
-- El aviso de privacidad y los términos de uso quedan publicados en la web (versión 2026-12).
-- Solo cambia las versiones que siguen en el valor inicial "1"; si ya las subiste desde el panel, no las toca.
-- Cuando cambies los textos, sube la versión desde el panel (Configuración → Legal) y en web/src/app/core/legal.ts.
-- =====================================================================

UPDATE configuracion
   SET valor = '"2026-12"'
 WHERE clave IN ('version_terminos', 'version_privacidad')
   AND valor = '"1"';
