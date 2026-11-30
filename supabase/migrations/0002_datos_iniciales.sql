-- Datos iniciales: categorías, ajustes y productos de ejemplo.
-- Los productos de ejemplo se pueden editar o borrar desde el panel /admin.

insert into public.categorias (id, nombre, descripcion, orden) values
  ('perfumeria', 'Perfumería', 'Atomizadores y frascos para perfume', 1),
  ('cosmeticos', 'Cosméticos', 'Potes, cremeras y envases para cremas', 2),
  ('goteros', 'Goteros', 'Para aceites, esencias y sueros', 3),
  ('roll-on', 'Roll-on', 'Para fragancias y aceites', 4),
  ('vidrio', 'Frascos de vidrio', 'Para alimentos, velas y más', 5),
  ('plasticos', 'Envases plásticos', 'Botellas, galones y dispensadores', 6),
  ('tapas', 'Tapas y válvulas', 'Tapas, atomizadores y pistolas', 7)
on conflict (id) do nothing;

insert into public.ajustes (clave, valor) values
  ('whatsapp_numero', ''),                -- ej: 573001234567 (con 57 adelante, sin espacios)
  ('whatsapp_enlace', 'https://wa.me/qr/2HTN73WP56UKO1'),
  ('horario', ''),
  ('domicilios', 'true'),
  ('mensaje_domicilio', 'El valor del domicilio se confirma por WhatsApp según el barrio.')
on conflict (clave) do nothing;

insert into public.productos (nombre, categoria_id, descripcion, cantidad_minima, multiplo, orden)
select * from (values
  ('Frasco atomizador para perfume', 'perfumeria', 'Vidrio transparente con atomizador', 1, 1, 1),
  ('Frasco gotero ámbar', 'goteros', 'Vidrio ámbar con gotero', 1, 1, 2),
  ('Frasco roll-on', 'roll-on', 'Vidrio con bola roll-on', 1, 1, 3),
  ('Pote para crema', 'cosmeticos', 'Con tapa rosca', 1, 1, 4),
  ('Frasco de vidrio con tapa', 'vidrio', 'Boca ancha, tapa metálica', 1, 1, 5),
  ('Botella plástica con dispensador', 'plasticos', 'Para jabón, gel o shampoo', 1, 1, 6),
  ('Tapa con válvula atomizadora', 'tapas', 'Para frascos de perfume', 1, 1, 7),
  ('Pote cosmético pequeño', 'cosmeticos', 'Ideal para muestras', 1, 1, 8)
) as v(nombre, categoria_id, descripcion, cantidad_minima, multiplo, orden)
where not exists (select 1 from public.productos);
