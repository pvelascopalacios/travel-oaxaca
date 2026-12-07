-- Contacto del equipo para cambiar de plan (WhatsApp con lada, enlace o texto libre).
-- Se edita desde el panel (Configuración) y el portal del negocio lo lee sin iniciar sesión.
INSERT INTO configuracion (clave, tipo, valor, descripcion) VALUES
 ('contacto_planes', 'texto', '""',
  'Contacto del equipo para cambiar de plan: un WhatsApp (+52 951 000 0000), un enlace (https://...) o un texto. Vacío = el portal solo dice «Escríbenos».')
ON CONFLICT (clave) DO NOTHING;
