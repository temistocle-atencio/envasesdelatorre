-- Segunda fase: venta en el local (caja), stock de pedidos en línea, órdenes de compra,
-- gastos fijos y presupuesto de gastos.

-- ---------- Pedidos: canal y stock ----------
alter table public.pedidos add column if not exists canal text not null default 'web' check (canal in ('web', 'local'));
alter table public.pedidos add column if not exists atendio uuid references auth.users (id) on delete set null;
alter table public.pedidos add column if not exists stock_descontado boolean not null default false;

-- El stock de un pedido en línea se descuenta al confirmarlo y se devuelve si se cancela.
create or replace function public.stock_de_pedido()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_signo int;
begin
  if new.estado = 'cancelado' and old.stock_descontado then
    v_signo := 1;
    new.stock_descontado := false;
  elsif new.estado in ('confirmado', 'listo', 'enviado', 'entregado') and not old.stock_descontado then
    v_signo := -1;
    new.stock_descontado := true;
  else
    return new;
  end if;
  update public.productos p
     set existencias = greatest(0, p.existencias + v_signo * i.cantidad)
    from public.pedido_items i
   where i.pedido_numero = new.numero and i.producto_id = p.id and p.existencias is not null;
  return new;
end $$;

drop trigger if exists stock_al_cambiar_estado on public.pedidos;
create trigger stock_al_cambiar_estado before update of estado on public.pedidos
  for each row execute function public.stock_de_pedido();

-- ---------- Venta en el local ----------
-- pagos: [{ "metodo": "Efectivo", "valor": 20000 }]. Fiado: sin pagos o pago parcial, con nombre y celular del cliente.
create or replace function public.registrar_venta(datos jsonb, items jsonb, pagos jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_pedido public.pedidos;
  v_item jsonb;
  v_pago jsonb;
  v_producto public.productos;
  v_cantidad int;
  v_precio int;
  v_total int := 0;
  v_pagado int := 0;
  v_fiado boolean := coalesce((datos ->> 'fiado')::boolean, false);
  v_nombre text := trim(coalesce(datos ->> 'nombre', ''));
  v_telefono text := trim(coalesce(datos ->> 'telefono', ''));
begin
  perform public.exigir_personal();
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'La venta está vacía'; end if;
  if v_fiado and (length(v_nombre) < 2 or length(regexp_replace(v_telefono, '\D', '', 'g')) < 7) then
    raise exception 'Para fiar escribe el nombre y el celular del cliente';
  end if;

  insert into public.pedidos (cliente_nombre, cliente_telefono, entrega, notas, estado, canal, atendio, acepta_datos, stock_descontado, vence)
  values (coalesce(nullif(v_nombre, ''), 'Cliente de mostrador'), v_telefono, 'recoger', left(coalesce(datos ->> 'nota', ''), 500),
          'entregado', 'local', auth.uid(), true, true, nullif(datos ->> 'vence', '')::date)
  returning * into v_pedido;

  for v_item in select * from jsonb_array_elements(items) loop
    select * into v_producto from public.productos where id = (v_item ->> 'producto_id')::uuid for update;
    if not found then raise exception 'Un producto de la venta no existe'; end if;
    v_cantidad := (v_item ->> 'cantidad')::int;
    if v_cantidad is null or v_cantidad <= 0 then raise exception 'Revisa la cantidad de "%"', v_producto.nombre; end if;
    if v_producto.existencias is not null and v_cantidad > v_producto.existencias then
      raise exception 'No alcanza: de "%" quedan %', v_producto.nombre, v_producto.existencias;
    end if;
    -- El precio sale de la base de datos. Solo si el producto no tiene precio se usa el que escribió el vendedor.
    v_precio := coalesce(v_producto.precio, nullif(v_item ->> 'precio', '')::int);
    if v_precio is null or v_precio < 0 then raise exception 'Escribe el precio de "%"', v_producto.nombre; end if;

    insert into public.pedido_items (pedido_numero, producto_id, nombre, referencia, precio_unitario, cantidad, subtotal)
    values (v_pedido.numero, v_producto.id, v_producto.nombre, v_producto.referencia, v_precio, v_cantidad, v_precio * v_cantidad);
    update public.productos set existencias = existencias - v_cantidad where id = v_producto.id and existencias is not null;
    v_total := v_total + v_precio * v_cantidad;
  end loop;

  update public.pedidos set total = v_total where pedidos.numero = v_pedido.numero;

  if jsonb_typeof(pagos) = 'array' then
    for v_pago in select * from jsonb_array_elements(pagos) loop
      if coalesce((v_pago ->> 'valor')::int, 0) > 0 then
        insert into public.movimientos (tipo, pedido_numero, valor, metodo, usuario_id)
        values ('cobro_pedido', v_pedido.numero, (v_pago ->> 'valor')::int, coalesce(nullif(v_pago ->> 'metodo', ''), 'Efectivo'), auth.uid());
        v_pagado := v_pagado + (v_pago ->> 'valor')::int;
      end if;
    end loop;
  end if;
  if v_pagado > v_total then raise exception 'Lo pagado (%) supera el total (%)', v_pagado, v_total; end if;
  if not v_fiado and v_pagado < v_total then raise exception 'Faltan % por pagar', v_total - v_pagado; end if;

  return v_pedido.numero;
end $$;

-- ---------- Órdenes de compra ----------
do $$ begin create type public.estado_orden as enum ('pendiente', 'recibida', 'cancelada');
exception when duplicate_object then null; end $$;

create table if not exists public.ordenes_compra (
  numero bigint generated always as identity primary key,
  proveedor_id uuid references public.proveedores (id) on delete set null,
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  fecha_estimada date,
  estado public.estado_orden not null default 'pendiente',
  notas text not null default '',
  compra_numero bigint references public.compras (numero) on delete set null,
  usuario_id uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);

create table if not exists public.orden_items (
  id bigint generated always as identity primary key,
  orden_numero bigint not null references public.ordenes_compra (numero) on delete cascade,
  producto_id uuid references public.productos (id) on delete set null,
  nombre text not null,
  cantidad int not null check (cantidad > 0),
  costo_unitario int not null default 0 check (costo_unitario >= 0)
);

-- Recibir la orden: se vuelve una compra (sube el stock) con las cantidades que llegaron.
create or replace function public.recibir_orden(p_numero bigint, datos jsonb, items jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_orden public.ordenes_compra; v_compra bigint;
begin
  perform public.exigir_admin();
  select * into v_orden from public.ordenes_compra where numero = p_numero for update;
  if not found or v_orden.estado <> 'pendiente' then raise exception 'La orden no existe o ya no está pendiente'; end if;
  v_compra := public.registrar_compra(
    jsonb_build_object('proveedor_id', v_orden.proveedor_id, 'factura', coalesce(datos ->> 'factura', ''), 'forma', coalesce(datos ->> 'forma', 'contado'),
                       'metodo', coalesce(datos ->> 'metodo', 'Efectivo'), 'vence', coalesce(datos ->> 'vence', '')),
    items);
  update public.ordenes_compra set estado = 'recibida', compra_numero = v_compra where numero = p_numero;
  return v_compra;
end $$;

-- ---------- Gastos fijos ----------
create table if not exists public.gastos_fijos (
  id uuid primary key default gen_random_uuid(),
  descripcion text not null,
  categoria_id uuid references public.gasto_categorias (id) on delete set null,
  proveedor_id uuid references public.proveedores (id) on delete set null,
  valor int not null check (valor > 0),
  dia_pago int not null default 1 check (dia_pago between 1 and 31),
  metodo text not null default 'Efectivo',
  activo boolean not null default true,
  ultimo_pago date,
  creado_en timestamptz not null default now()
);

-- Pagar el gasto fijo de este mes: queda como un gasto de contado.
create or replace function public.pagar_gasto_fijo(p_id uuid, p_metodo text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_fijo public.gastos_fijos; v_gasto bigint; v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  perform public.exigir_admin();
  select * into v_fijo from public.gastos_fijos where id = p_id and activo for update;
  if not found then raise exception 'El gasto fijo no existe o está inactivo'; end if;
  if v_fijo.ultimo_pago is not null and date_trunc('month', v_fijo.ultimo_pago) = date_trunc('month', v_hoy) then
    raise exception 'Este gasto ya se pagó este mes';
  end if;
  v_gasto := public.registrar_gasto(jsonb_build_object(
    'descripcion', v_fijo.descripcion || ' · ' || to_char(v_hoy, 'MM/YYYY'), 'valor', v_fijo.valor,
    'categoria_id', coalesce(v_fijo.categoria_id::text, ''), 'proveedor_id', coalesce(v_fijo.proveedor_id::text, ''),
    'forma', 'contado', 'metodo', coalesce(nullif(p_metodo, ''), v_fijo.metodo), 'fecha', v_hoy::text));
  update public.gastos_fijos set ultimo_pago = v_hoy where id = p_id;
  return v_gasto;
end $$;

-- ---------- Presupuesto de gastos ----------
create table if not exists public.presupuestos (
  mes date not null check (extract(day from mes) = 1),
  categoria_id uuid not null references public.gasto_categorias (id) on delete cascade,
  valor int not null check (valor >= 0),
  primary key (mes, categoria_id)
);

-- ---------- Seguridad ----------
alter table public.ordenes_compra enable row level security;
alter table public.orden_items enable row level security;
alter table public.gastos_fijos enable row level security;
alter table public.presupuestos enable row level security;

drop policy if exists "admin ordenes" on public.ordenes_compra;
create policy "admin ordenes" on public.ordenes_compra for all using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin items orden" on public.orden_items;
create policy "admin items orden" on public.orden_items for all using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin gastos fijos" on public.gastos_fijos;
create policy "admin gastos fijos" on public.gastos_fijos for all using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin presupuestos" on public.presupuestos;
create policy "admin presupuestos" on public.presupuestos for all using (public.es_admin()) with check (public.es_admin());

-- Las funciones internas que usan otras funciones no se llaman solas desde la página.
revoke all on function public.stock_de_pedido() from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['registrar_venta(jsonb,jsonb,jsonb)', 'recibir_orden(bigint,jsonb,jsonb)', 'pagar_gasto_fijo(uuid,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
