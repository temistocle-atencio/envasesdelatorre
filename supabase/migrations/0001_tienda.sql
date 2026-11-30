-- Base de datos de la tienda Envases De La Torre
-- Tablas: perfiles, categorias, productos, pedidos, pedido_items, ajustes
-- Roles del personal: admin (todo) y vendedor (atiende pedidos y existencias)

create extension if not exists pgcrypto;

-- ---------- Tipos ----------
do $$ begin
  create type public.rol_personal as enum ('admin', 'vendedor');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.estado_pedido as enum ('nuevo', 'confirmado', 'listo', 'enviado', 'entregado', 'cancelado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.tipo_entrega as enum ('recoger', 'domicilio');
exception when duplicate_object then null; end $$;

-- ---------- Perfiles (personal de la tienda) ----------
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  correo text not null default '',
  rol public.rol_personal,            -- null = sin acceso al panel
  creado_en timestamptz not null default now()
);

-- Cada usuario nuevo de Auth recibe un perfil sin rol. Un admin le da el rol desde el panel.
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, correo)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nombre', ''), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

create or replace function public.mi_rol()
returns public.rol_personal language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where id = auth.uid()
$$;

create or replace function public.es_personal()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select rol is not null from public.perfiles where id = auth.uid()), false)
$$;

create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select rol = 'admin' from public.perfiles where id = auth.uid()), false)
$$;

-- ---------- Categorías ----------
create table if not exists public.categorias (
  id text primary key,                -- ej: 'perfumeria'
  nombre text not null,
  descripcion text not null default '',
  orden int not null default 0,
  activa boolean not null default true
);

-- ---------- Productos ----------
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria_id text references public.categorias (id) on update cascade on delete set null,
  descripcion text not null default '',
  referencia text not null default '',
  precio int check (precio is null or precio >= 0),   -- pesos colombianos por unidad; null = consultar precio
  cantidad_minima int not null default 1 check (cantidad_minima >= 1),
  multiplo int not null default 1 check (multiplo >= 1),   -- se vende de a cuántas unidades
  existencias int check (existencias is null or existencias >= 0),  -- null = no se controla
  agotado boolean not null default false,
  activo boolean not null default true,
  destacado boolean not null default false,
  imagen text,                          -- ruta dentro del bucket "productos"
  orden int not null default 0,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists productos_categoria_idx on public.productos (categoria_id);

-- Un vendedor puede cambiar existencias y "agotado", pero no nombre, precio ni otros datos.
create or replace function public.proteger_producto()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  if not public.es_admin() then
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

drop trigger if exists antes_de_actualizar_producto on public.productos;
create trigger antes_de_actualizar_producto before update on public.productos
  for each row execute function public.proteger_producto();

-- ---------- Ajustes de la tienda ----------
create table if not exists public.ajustes (
  clave text primary key,
  valor text not null default ''
);

-- ---------- Pedidos ----------
create table if not exists public.pedidos (
  numero bigint generated always as identity primary key,
  codigo uuid not null unique default gen_random_uuid(),   -- código privado para que el cliente vea su pedido
  cliente_nombre text not null,
  cliente_telefono text not null,
  cliente_correo text not null default '',
  entrega public.tipo_entrega not null default 'recoger',
  direccion text not null default '',
  notas text not null default '',
  estado public.estado_pedido not null default 'nuevo',
  total int not null default 0,
  tiene_precios_pendientes boolean not null default false,
  nota_interna text not null default '',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists pedidos_estado_idx on public.pedidos (estado, creado_en desc);

create table if not exists public.pedido_items (
  id bigint generated always as identity primary key,
  pedido_numero bigint not null references public.pedidos (numero) on delete cascade,
  producto_id uuid references public.productos (id) on delete set null,
  nombre text not null,
  referencia text not null default '',
  precio_unitario int,                  -- null = precio a confirmar
  cantidad int not null check (cantidad > 0),
  subtotal int
);
create index if not exists pedido_items_pedido_idx on public.pedido_items (pedido_numero);

create or replace function public.tocar_pedido()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

drop trigger if exists antes_de_actualizar_pedido on public.pedidos;
create trigger antes_de_actualizar_pedido before update on public.pedidos
  for each row execute function public.tocar_pedido();

-- ---------- Crear pedido (lo usa la tienda pública) ----------
-- Los precios se toman de la base de datos, nunca del navegador.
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
  v_pedido public.pedidos;
  v_item jsonb;
  v_producto public.productos;
  v_cantidad int;
  v_total int := 0;
  v_pendiente boolean := false;
begin
  if length(v_nombre) < 2 then raise exception 'Escribe tu nombre'; end if;
  if length(regexp_replace(v_telefono, '\D', '', 'g')) < 7 then raise exception 'Escribe un celular válido'; end if;
  if v_entrega = 'domicilio' and length(v_direccion) < 5 then raise exception 'Escribe la dirección de entrega'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'El carrito está vacío'; end if;
  if jsonb_array_length(items) > 50 then raise exception 'Demasiados productos en un pedido'; end if;

  insert into public.pedidos (cliente_nombre, cliente_telefono, cliente_correo, entrega, direccion, notas)
  values (left(v_nombre, 120), left(v_telefono, 30), left(v_correo, 120), v_entrega, left(v_direccion, 300), left(v_notas, 1000))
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

-- Consultar un pedido con su código privado (página de confirmación del cliente).
create or replace function public.ver_pedido(p_codigo uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'numero', p.numero,
    'estado', p.estado,
    'cliente_nombre', p.cliente_nombre,
    'entrega', p.entrega,
    'direccion', p.direccion,
    'notas', p.notas,
    'total', p.total,
    'tiene_precios_pendientes', p.tiene_precios_pendientes,
    'creado_en', p.creado_en,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'referencia', i.referencia, 'precio_unitario', i.precio_unitario,
                                          'cantidad', i.cantidad, 'subtotal', i.subtotal) order by i.id)
      from public.pedido_items i where i.pedido_numero = p.numero), '[]'::jsonb)
  )
  from public.pedidos p where p.codigo = p_codigo
$$;

-- ---------- Seguridad (RLS) ----------
alter table public.perfiles enable row level security;
alter table public.categorias enable row level security;
alter table public.productos enable row level security;
alter table public.ajustes enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_items enable row level security;

-- Perfiles: cada quien ve el suyo; el admin ve y cambia todos.
drop policy if exists "ver mi perfil" on public.perfiles;
create policy "ver mi perfil" on public.perfiles for select using (id = auth.uid() or public.es_admin());
drop policy if exists "admin cambia perfiles" on public.perfiles;
create policy "admin cambia perfiles" on public.perfiles for update using (public.es_admin()) with check (public.es_admin());
drop policy if exists "admin borra perfiles" on public.perfiles;
create policy "admin borra perfiles" on public.perfiles for delete using (public.es_admin() and id <> auth.uid());

-- Categorías: todos ven las activas; el personal ve todas; el admin las administra.
drop policy if exists "ver categorias" on public.categorias;
create policy "ver categorias" on public.categorias for select using (activa or public.es_personal());
drop policy if exists "admin categorias" on public.categorias;
create policy "admin categorias" on public.categorias for all using (public.es_admin()) with check (public.es_admin());

-- Productos: todos ven los activos; el personal ve todos y los actualiza; solo el admin crea y borra.
drop policy if exists "ver productos" on public.productos;
create policy "ver productos" on public.productos for select using (activo or public.es_personal());
drop policy if exists "personal actualiza productos" on public.productos;
create policy "personal actualiza productos" on public.productos for update using (public.es_personal()) with check (public.es_personal());
drop policy if exists "admin crea productos" on public.productos;
create policy "admin crea productos" on public.productos for insert with check (public.es_admin());
drop policy if exists "admin borra productos" on public.productos;
create policy "admin borra productos" on public.productos for delete using (public.es_admin());

-- Ajustes: todos los leen (número de WhatsApp, horario); solo el admin los cambia.
drop policy if exists "ver ajustes" on public.ajustes;
create policy "ver ajustes" on public.ajustes for select using (true);
drop policy if exists "admin ajustes" on public.ajustes;
create policy "admin ajustes" on public.ajustes for all using (public.es_admin()) with check (public.es_admin());

-- Pedidos: solo el personal los ve y los atiende. El público los crea con crear_pedido().
drop policy if exists "personal ve pedidos" on public.pedidos;
create policy "personal ve pedidos" on public.pedidos for select using (public.es_personal());
drop policy if exists "personal actualiza pedidos" on public.pedidos;
create policy "personal actualiza pedidos" on public.pedidos for update using (public.es_personal()) with check (public.es_personal());
drop policy if exists "admin borra pedidos" on public.pedidos;
create policy "admin borra pedidos" on public.pedidos for delete using (public.es_admin());
drop policy if exists "personal ve items" on public.pedido_items;
create policy "personal ve items" on public.pedido_items for select using (public.es_personal());

-- Permisos de las funciones
revoke all on function public.crear_pedido(jsonb, jsonb) from public;
grant execute on function public.crear_pedido(jsonb, jsonb) to anon, authenticated;
revoke all on function public.ver_pedido(uuid) from public;
grant execute on function public.ver_pedido(uuid) to anon, authenticated;

-- ---------- Fotos de productos (Storage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ver fotos productos" on storage.objects;
create policy "ver fotos productos" on storage.objects for select using (bucket_id = 'productos');
drop policy if exists "admin sube fotos" on storage.objects;
create policy "admin sube fotos" on storage.objects for insert with check (bucket_id = 'productos' and public.es_admin());
drop policy if exists "admin cambia fotos" on storage.objects;
create policy "admin cambia fotos" on storage.objects for update using (bucket_id = 'productos' and public.es_admin());
drop policy if exists "admin borra fotos" on storage.objects;
create policy "admin borra fotos" on storage.objects for delete using (bucket_id = 'productos' and public.es_admin());

-- ---------- Pedidos en tiempo real para el panel ----------
do $$ begin
  alter publication supabase_realtime add table public.pedidos;
exception when duplicate_object then null; end $$;
