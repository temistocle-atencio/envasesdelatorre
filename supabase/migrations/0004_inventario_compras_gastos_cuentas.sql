-- Inventario, compras, gastos y cuentas (por cobrar, por pagar y flujo de efectivo).
-- Toda plata que entra o sale queda en la tabla "movimientos". Así cuadran los saldos y el flujo.

-- ---------- Productos: código de barras y valor de compra ----------
alter table public.productos add column if not exists codigo_barras text not null default '';
alter table public.productos add column if not exists costo int check (costo is null or costo >= 0);
create index if not exists productos_codigo_idx on public.productos (codigo_barras);

-- El valor de compra (costo) solo lo ve el personal: la tienda pública lee una vista sin esa columna.
-- (Las políticas RLS no ocultan columnas, por eso se quitan los permisos de columna al público.)
revoke select on public.productos from anon;
grant select (id, nombre, categoria_id, descripcion, referencia, precio, cantidad_minima, multiplo, existencias,
              agotado, activo, destacado, imagen, orden, creado_en, actualizado_en, codigo_barras)
  on public.productos to anon;

-- Un vendedor tampoco puede cambiar el código ni el costo.
create or replace function public.proteger_producto()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  if current_user in ('anon', 'authenticated') and not public.es_admin() then
    if new.nombre is distinct from old.nombre
      or new.precio is distinct from old.precio
      or new.costo is distinct from old.costo
      or new.codigo_barras is distinct from old.codigo_barras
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

-- ---------- Tipos ----------
do $$ begin create type public.forma_pago as enum ('contado', 'credito');
exception when duplicate_object then null; end $$;
do $$ begin create type public.tipo_movimiento as enum ('cobro_pedido', 'pago_compra', 'pago_gasto');
exception when duplicate_object then null; end $$;

-- ---------- Proveedores ----------
create table if not exists public.proveedores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  documento text not null default '',      -- NIT o cédula
  telefono text not null default '',
  vendedor text not null default '',
  celular_vendedor text not null default '',
  forma_pago public.forma_pago not null default 'contado',
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ---------- Compras ----------
create table if not exists public.compras (
  numero bigint generated always as identity primary key,
  proveedor_id uuid references public.proveedores (id) on delete set null,
  factura text not null default '',
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  forma public.forma_pago not null default 'contado',
  vence date,                                -- para compras a crédito
  total int not null default 0,
  anulada boolean not null default false,
  motivo_anulacion text not null default '',
  usuario_id uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);

create table if not exists public.compra_items (
  id bigint generated always as identity primary key,
  compra_numero bigint not null references public.compras (numero) on delete cascade,
  producto_id uuid references public.productos (id) on delete set null,
  nombre text not null,
  cantidad int not null check (cantidad > 0),
  costo_unitario int not null check (costo_unitario >= 0),
  subtotal int not null
);
create index if not exists compra_items_compra_idx on public.compra_items (compra_numero);

-- ---------- Gastos ----------
create table if not exists public.gasto_categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  activa boolean not null default true
);

create table if not exists public.gastos (
  numero bigint generated always as identity primary key,
  categoria_id uuid references public.gasto_categorias (id) on delete set null,
  proveedor_id uuid references public.proveedores (id) on delete set null,
  descripcion text not null,
  valor int not null check (valor > 0),
  fecha date not null default (now() at time zone 'America/Bogota')::date,
  forma public.forma_pago not null default 'contado',
  vence date,
  anulado boolean not null default false,
  motivo_anulacion text not null default '',
  usuario_id uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);

-- ---------- Pedidos: cobro ----------
alter table public.pedidos add column if not exists vence date;   -- si se le fía al cliente

-- ---------- Movimientos de plata ----------
create table if not exists public.movimientos (
  id bigint generated always as identity primary key,
  tipo public.tipo_movimiento not null,
  pedido_numero bigint references public.pedidos (numero) on delete cascade,
  compra_numero bigint references public.compras (numero) on delete cascade,
  gasto_numero bigint references public.gastos (numero) on delete cascade,
  valor int not null check (valor > 0),
  metodo text not null default 'Efectivo',          -- Efectivo, Nequi, Daviplata, Transferencia, Tarjeta
  fecha timestamptz not null default now(),
  nota text not null default '',
  anulado boolean not null default false,
  motivo_anulacion text not null default '',
  usuario_id uuid references auth.users (id) on delete set null,
  check (
    (tipo = 'cobro_pedido' and pedido_numero is not null) or
    (tipo = 'pago_compra' and compra_numero is not null) or
    (tipo = 'pago_gasto' and gasto_numero is not null)
  )
);
create index if not exists movimientos_fecha_idx on public.movimientos (fecha);

-- ---------- Saldos ----------
create or replace view public.cuentas_por_pagar with (security_invoker = true) as
select 'compra'::text as origen, c.numero, c.fecha, c.vence, coalesce(p.nombre, 'Sin proveedor') as tercero,
       coalesce(p.documento, '') as documento, coalesce(nullif(c.factura, ''), 'Compra ' || c.numero) as concepto,
       c.total,
       coalesce((select sum(m.valor) from public.movimientos m where m.compra_numero = c.numero and not m.anulado), 0)::int as abonado
from public.compras c left join public.proveedores p on p.id = c.proveedor_id
where not c.anulada
union all
select 'gasto', g.numero, g.fecha, g.vence, coalesce(p.nombre, 'Sin proveedor'), coalesce(p.documento, ''), g.descripcion, g.valor,
       coalesce((select sum(m.valor) from public.movimientos m where m.gasto_numero = g.numero and not m.anulado), 0)::int
from public.gastos g left join public.proveedores p on p.id = g.proveedor_id
where not g.anulado;

create or replace view public.cuentas_por_cobrar with (security_invoker = true) as
select p.numero, (p.creado_en at time zone 'America/Bogota')::date as fecha, p.vence, p.cliente_nombre, p.cliente_telefono,
       p.estado, p.total,
       coalesce((select sum(m.valor) from public.movimientos m where m.pedido_numero = p.numero and not m.anulado), 0)::int as abonado
from public.pedidos p
where p.estado <> 'cancelado';

-- ---------- Funciones (todo lo que mueve stock o plata pasa por aquí) ----------
create or replace function public.exigir_admin() returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'Solo un administrador puede hacer esto'; end if;
end $$;

create or replace function public.exigir_personal() returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_personal() then raise exception 'No tienes permiso para hacer esto'; end if;
end $$;

-- Registrar una compra: sube el stock y actualiza el valor de compra de cada producto.
create or replace function public.registrar_compra(datos jsonb, items jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_compra public.compras;
  v_item jsonb;
  v_producto public.productos;
  v_cantidad int;
  v_costo int;
  v_total int := 0;
  v_forma public.forma_pago := coalesce(nullif(datos ->> 'forma', ''), 'contado')::public.forma_pago;
begin
  perform public.exigir_admin();
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'Agrega al menos un producto'; end if;

  insert into public.compras (proveedor_id, factura, fecha, forma, vence, usuario_id)
  values (nullif(datos ->> 'proveedor_id', '')::uuid, left(coalesce(datos ->> 'factura', ''), 60),
          coalesce(nullif(datos ->> 'fecha', '')::date, (now() at time zone 'America/Bogota')::date),
          v_forma, nullif(datos ->> 'vence', '')::date, auth.uid())
  returning * into v_compra;

  for v_item in select * from jsonb_array_elements(items) loop
    select * into v_producto from public.productos where id = (v_item ->> 'producto_id')::uuid for update;
    if not found then raise exception 'Un producto de la compra no existe'; end if;
    v_cantidad := (v_item ->> 'cantidad')::int;
    v_costo := (v_item ->> 'costo_unitario')::int;
    if v_cantidad is null or v_cantidad <= 0 then raise exception 'Revisa la cantidad de "%"', v_producto.nombre; end if;
    if v_costo is null or v_costo < 0 then raise exception 'Revisa el costo de "%"', v_producto.nombre; end if;

    insert into public.compra_items (compra_numero, producto_id, nombre, cantidad, costo_unitario, subtotal)
    values (v_compra.numero, v_producto.id, v_producto.nombre, v_cantidad, v_costo, v_cantidad * v_costo);

    update public.productos
      set existencias = coalesce(existencias, 0) + v_cantidad,
          costo = v_costo,
          agotado = false
      where id = v_producto.id;
    v_total := v_total + v_cantidad * v_costo;
  end loop;

  update public.compras set total = v_total where compras.numero = v_compra.numero;

  if v_forma = 'contado' and v_total > 0 then
    insert into public.movimientos (tipo, compra_numero, valor, metodo, usuario_id)
    values ('pago_compra', v_compra.numero, v_total, coalesce(nullif(datos ->> 'metodo', ''), 'Efectivo'), auth.uid());
  end if;
  return v_compra.numero;
end $$;

-- Anular una compra: devuelve el stock y anula sus pagos.
create or replace function public.anular_compra(p_numero bigint, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare v_item record;
begin
  perform public.exigir_admin();
  if length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  if not exists (select 1 from public.compras where numero = p_numero and not anulada) then
    raise exception 'La compra no existe o ya estaba anulada';
  end if;
  for v_item in select producto_id, cantidad from public.compra_items where compra_numero = p_numero loop
    update public.productos set existencias = greatest(0, coalesce(existencias, 0) - v_item.cantidad) where id = v_item.producto_id;
  end loop;
  update public.compras set anulada = true, motivo_anulacion = trim(p_motivo) where numero = p_numero;
  update public.movimientos set anulado = true, motivo_anulacion = 'Compra anulada' where compra_numero = p_numero and not anulado;
end $$;

-- Registrar un gasto (contado: sale la plata de una vez; crédito: queda por pagar).
create or replace function public.registrar_gasto(datos jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_gasto public.gastos;
  v_forma public.forma_pago := coalesce(nullif(datos ->> 'forma', ''), 'contado')::public.forma_pago;
  v_valor int := (datos ->> 'valor')::int;
begin
  perform public.exigir_admin();
  if length(trim(coalesce(datos ->> 'descripcion', ''))) < 3 then raise exception 'Escribe la descripción del gasto'; end if;
  if v_valor is null or v_valor <= 0 then raise exception 'Escribe el valor del gasto'; end if;
  insert into public.gastos (categoria_id, proveedor_id, descripcion, valor, fecha, forma, vence, usuario_id)
  values (nullif(datos ->> 'categoria_id', '')::uuid, nullif(datos ->> 'proveedor_id', '')::uuid, left(trim(datos ->> 'descripcion'), 200),
          v_valor, coalesce(nullif(datos ->> 'fecha', '')::date, (now() at time zone 'America/Bogota')::date), v_forma,
          nullif(datos ->> 'vence', '')::date, auth.uid())
  returning * into v_gasto;
  if v_forma = 'contado' then
    insert into public.movimientos (tipo, gasto_numero, valor, metodo, usuario_id)
    values ('pago_gasto', v_gasto.numero, v_valor, coalesce(nullif(datos ->> 'metodo', ''), 'Efectivo'), auth.uid());
  end if;
  return v_gasto.numero;
end $$;

create or replace function public.anular_gasto(p_numero bigint, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_admin();
  if length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  update public.gastos set anulado = true, motivo_anulacion = trim(p_motivo) where numero = p_numero and not anulado;
  if not found then raise exception 'El gasto no existe o ya estaba anulado'; end if;
  update public.movimientos set anulado = true, motivo_anulacion = 'Gasto anulado' where gasto_numero = p_numero and not anulado;
end $$;

-- Abonar: cobrar un pedido (vendedor o admin) o pagar una compra o un gasto (solo admin). No deja pasar del saldo.
create or replace function public.registrar_abono(p_tipo public.tipo_movimiento, p_numero bigint, p_valor int, p_metodo text, p_nota text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_total int; v_abonado int;
begin
  if p_tipo = 'cobro_pedido' then perform public.exigir_personal(); else perform public.exigir_admin(); end if;
  if p_valor is null or p_valor <= 0 then raise exception 'Escribe el valor del abono'; end if;

  if p_tipo = 'cobro_pedido' then
    select total into v_total from public.pedidos where numero = p_numero and estado <> 'cancelado';
    select coalesce(sum(valor), 0) into v_abonado from public.movimientos where pedido_numero = p_numero and not anulado;
  elsif p_tipo = 'pago_compra' then
    select total into v_total from public.compras where numero = p_numero and not anulada;
    select coalesce(sum(valor), 0) into v_abonado from public.movimientos where compra_numero = p_numero and not anulado;
  else
    select valor into v_total from public.gastos where numero = p_numero and not anulado;
    select coalesce(sum(valor), 0) into v_abonado from public.movimientos where gasto_numero = p_numero and not anulado;
  end if;
  if v_total is null then raise exception 'No se encontró el documento o está anulado'; end if;
  if p_valor > v_total - v_abonado then raise exception 'El abono supera el saldo pendiente (%)', v_total - v_abonado; end if;

  insert into public.movimientos (tipo, pedido_numero, compra_numero, gasto_numero, valor, metodo, nota, usuario_id)
  values (p_tipo,
          case when p_tipo = 'cobro_pedido' then p_numero end,
          case when p_tipo = 'pago_compra' then p_numero end,
          case when p_tipo = 'pago_gasto' then p_numero end,
          p_valor, coalesce(nullif(p_metodo, ''), 'Efectivo'), left(coalesce(p_nota, ''), 200), auth.uid());
end $$;

create or replace function public.anular_abono(p_id bigint, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_admin();
  if length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  update public.movimientos set anulado = true, motivo_anulacion = trim(p_motivo) where id = p_id and not anulado;
  if not found then raise exception 'El abono no existe o ya estaba anulado'; end if;
end $$;

-- Importar productos desde un archivo (CSV): crea los nuevos y actualiza los que ya existen por código o nombre.
create or replace function public.importar_productos(filas jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  f jsonb; v_id uuid; v_cat text; v_creados int := 0; v_actualizados int := 0;
  v_codigo text; v_nombre text;
begin
  perform public.exigir_admin();
  if jsonb_typeof(filas) <> 'array' then raise exception 'El archivo no tiene filas'; end if;
  for f in select * from jsonb_array_elements(filas) loop
    v_nombre := trim(coalesce(f ->> 'nombre', ''));
    if v_nombre = '' then continue; end if;
    v_codigo := trim(coalesce(f ->> 'codigo_barras', ''));
    select id into v_cat from public.categorias
      where lower(nombre) = lower(trim(coalesce(f ->> 'categoria', ''))) or id = lower(trim(coalesce(f ->> 'categoria', ''))) limit 1;
    select id into v_id from public.productos
      where (v_codigo <> '' and codigo_barras = v_codigo) or lower(nombre) = lower(v_nombre) limit 1;
    if v_id is null then
      insert into public.productos (nombre, codigo_barras, categoria_id, existencias, costo, precio)
      values (v_nombre, v_codigo, v_cat, nullif(f ->> 'stock', '')::int, nullif(f ->> 'valor_compra', '')::int, nullif(f ->> 'valor_venta', '')::int);
      v_creados := v_creados + 1;
    else
      update public.productos set
        codigo_barras = coalesce(nullif(v_codigo, ''), codigo_barras),
        categoria_id = coalesce(v_cat, categoria_id),
        existencias = coalesce(nullif(f ->> 'stock', '')::int, existencias),
        costo = coalesce(nullif(f ->> 'valor_compra', '')::int, costo),
        precio = coalesce(nullif(f ->> 'valor_venta', '')::int, precio)
      where id = v_id;
      v_actualizados := v_actualizados + 1;
    end if;
    v_id := null; v_cat := null;
  end loop;
  return jsonb_build_object('creados', v_creados, 'actualizados', v_actualizados);
end $$;

-- ---------- Seguridad ----------
alter table public.proveedores enable row level security;
alter table public.compras enable row level security;
alter table public.compra_items enable row level security;
alter table public.gasto_categorias enable row level security;
alter table public.gastos enable row level security;
alter table public.movimientos enable row level security;

-- El personal consulta; los cambios de plata y stock pasan por las funciones de arriba.
drop policy if exists "personal ve proveedores" on public.proveedores;
create policy "personal ve proveedores" on public.proveedores for select using (public.es_personal());
drop policy if exists "admin proveedores" on public.proveedores;
create policy "admin proveedores" on public.proveedores for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists "admin ve compras" on public.compras;
create policy "admin ve compras" on public.compras for select using (public.es_admin());
drop policy if exists "admin ve items compra" on public.compra_items;
create policy "admin ve items compra" on public.compra_items for select using (public.es_admin());

drop policy if exists "admin ve categorias gasto" on public.gasto_categorias;
create policy "admin ve categorias gasto" on public.gasto_categorias for select using (public.es_admin());
drop policy if exists "admin categorias gasto" on public.gasto_categorias;
create policy "admin categorias gasto" on public.gasto_categorias for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists "admin ve gastos" on public.gastos;
create policy "admin ve gastos" on public.gastos for select using (public.es_admin());

drop policy if exists "ver movimientos" on public.movimientos;
create policy "ver movimientos" on public.movimientos for select
  using (public.es_admin() or (public.es_personal() and tipo = 'cobro_pedido'));

do $$
declare f text;
begin
  foreach f in array array['registrar_compra(jsonb,jsonb)', 'anular_compra(bigint,text)', 'registrar_gasto(jsonb)', 'anular_gasto(bigint,text)',
                           'registrar_abono(public.tipo_movimiento,bigint,integer,text,text)', 'anular_abono(bigint,text)',
                           'importar_productos(jsonb)', 'exigir_admin()', 'exigir_personal()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Categorías de gastos iniciales
insert into public.gasto_categorias (nombre) values
  ('Arriendo'), ('Servicios públicos'), ('Nómina'), ('Transporte y domicilios'), ('Publicidad'), ('Mantenimiento'), ('Otros')
on conflict (nombre) do nothing;
