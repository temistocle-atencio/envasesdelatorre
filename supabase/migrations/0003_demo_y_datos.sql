-- Autorización de tratamiento de datos (Ley 1581 de 2012) y modo demostración.

alter table public.pedidos add column if not exists acepta_datos boolean not null default false;

insert into public.ajustes (clave, valor) values ('modo_demo', 'true')
on conflict (clave) do nothing;

-- crear_pedido ahora exige la autorización de datos del cliente.
create or replace function public.crear_pedido(cliente jsonb, items jsonb)
returns table (numero bigint, codigo uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_nombre text := trim(coalesce(cliente ->> 'nombre', ''));
  v_telefono text := trim(coalesce(cliente ->> 'telefono', ''));
  v_correo text := trim(coalesce(cliente ->> 'correo', ''));
  v_entrega public.tipo_entrega := coalesce(nullif(cliente ->> 'entrega', ''), 'recoger')::public.tipo_entrega;
  v_direccion text := trim(coalesce(cliente ->> 'direccion', ''));
  v_notas text := trim(coalesce(cliente ->> 'notas', ''));
  v_acepta boolean := coalesce((cliente ->> 'acepta_datos')::boolean, false);
  v_pedido public.pedidos;
  v_item jsonb;
  v_producto public.productos;
  v_cantidad int;
  v_total int := 0;
  v_pendiente boolean := false;
begin
  if not v_acepta then raise exception 'Debes autorizar el tratamiento de tus datos para hacer el pedido'; end if;
  if length(v_nombre) < 2 then raise exception 'Escribe tu nombre'; end if;
  if length(regexp_replace(v_telefono, '\D', '', 'g')) < 7 then raise exception 'Escribe un celular válido'; end if;
  if v_entrega = 'domicilio' and length(v_direccion) < 5 then raise exception 'Escribe la dirección de entrega'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'El carrito está vacío'; end if;
  if jsonb_array_length(items) > 50 then raise exception 'Demasiados productos en un pedido'; end if;

  insert into public.pedidos (cliente_nombre, cliente_telefono, cliente_correo, entrega, direccion, notas, acepta_datos)
  values (left(v_nombre, 120), left(v_telefono, 30), left(v_correo, 120), v_entrega, left(v_direccion, 300), left(v_notas, 1000), true)
  returning * into v_pedido;

  for v_item in select * from jsonb_array_elements(items) loop
    select * into v_producto from public.productos
      where id = (v_item ->> 'producto_id')::uuid and activo;
    if not found then raise exception 'Un producto del carrito ya no está disponible'; end if;
    if v_producto.agotado then raise exception '"%" está agotado', v_producto.nombre; end if;

    v_cantidad := (v_item ->> 'cantidad')::int;
    if v_cantidad is null or v_cantidad < v_producto.cantidad_minima then
      raise exception 'La cantidad mínima de "%" es %', v_producto.nombre, v_producto.cantidad_minima;
    end if;
    if v_cantidad % v_producto.multiplo <> 0 then
      raise exception '"%" se vende de a % unidades', v_producto.nombre, v_producto.multiplo;
    end if;
    if v_producto.existencias is not null and v_cantidad > v_producto.existencias then
      raise exception 'Solo quedan % unidades de "%"', v_producto.existencias, v_producto.nombre;
    end if;

    insert into public.pedido_items (pedido_numero, producto_id, nombre, referencia, precio_unitario, cantidad, subtotal)
    values (v_pedido.numero, v_producto.id, v_producto.nombre, v_producto.referencia, v_producto.precio, v_cantidad,
            case when v_producto.precio is null then null else v_producto.precio * v_cantidad end);

    if v_producto.precio is null then v_pendiente := true;
    else v_total := v_total + v_producto.precio * v_cantidad; end if;
  end loop;

  update public.pedidos set total = v_total, tiene_precios_pendientes = v_pendiente
    where pedidos.numero = v_pedido.numero;

  return query select v_pedido.numero, v_pedido.codigo;
end $$;

revoke all on function public.crear_pedido(jsonb, jsonb) from public;
grant execute on function public.crear_pedido(jsonb, jsonb) to anon, authenticated;

-- La protección de productos aplica a quienes usan la página (anon / authenticated), no al mantenimiento del servidor.
create or replace function public.proteger_producto()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  if current_user in ('anon', 'authenticated') and not public.es_admin() then
    if new.nombre is distinct from old.nombre
      or new.precio is distinct from old.precio
      or new.categoria_id is distinct from old.categoria_id
      or new.descripcion is distinct from old.descripcion
      or new.referencia is distinct from old.referencia
      or new.cantidad_minima is distinct from old.cantidad_minima
      or new.multiplo is distinct from old.multiplo
      or new.activo is distinct from old.activo
      or new.destacado is distinct from old.destacado
      or new.imagen is distinct from old.imagen
      or new.orden is distinct from old.orden then
      raise exception 'Solo un administrador puede cambiar estos datos del producto';
    end if;
  end if;
  return new;
end $$;

-- Precios y presentaciones de ejemplo para la demostración (se cambian desde el panel).
update public.productos set precio = 2500, referencia = 'AT-30', descripcion = 'Vidrio transparente de 30 ml con atomizador' where nombre = 'Frasco atomizador para perfume';
update public.productos set precio = 2000, referencia = 'GA-30', descripcion = 'Vidrio ámbar de 30 ml con gotero' where nombre = 'Frasco gotero ámbar';
update public.productos set precio = 1200, referencia = 'RO-10', descripcion = 'Vidrio de 10 ml con bola roll-on', existencias = 240 where nombre = 'Frasco roll-on';
update public.productos set precio = 1800, referencia = 'PC-50', descripcion = 'Pote de 50 g con tapa rosca' where nombre = 'Pote para crema';
update public.productos set precio = 2800, referencia = 'FV-250', descripcion = 'Vidrio de 250 ml, boca ancha y tapa metálica' where nombre = 'Frasco de vidrio con tapa';
update public.productos set precio = null, referencia = 'BD-500', descripcion = 'Botella de 500 ml con dispensador para jabón, gel o shampoo' where nombre = 'Botella plástica con dispensador';
update public.productos set precio = 900, referencia = 'TV-18', descripcion = 'Válvula atomizadora para frascos de perfume', cantidad_minima = 12, multiplo = 12 where nombre = 'Tapa con válvula atomizadora';
update public.productos set precio = 800, referencia = 'PC-10', descripcion = 'Pote de 10 g, ideal para muestras', cantidad_minima = 12, multiplo = 12 where nombre = 'Pote cosmético pequeño';
