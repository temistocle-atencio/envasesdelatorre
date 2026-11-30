-- Ficha completa del producto, igual a la del programa de escritorio.

alter table public.productos add column if not exists tipo text not null default 'producto' check (tipo in ('producto', 'insumo', 'receta'));
alter table public.productos add column if not exists en_linea boolean not null default true;      -- «Vender en línea»
alter table public.productos add column if not exists unidad text not null default 'Unidad';
alter table public.productos add column if not exists impuesto int not null default 0 check (impuesto in (0, 5, 19));
alter table public.productos add column if not exists vence date;
alter table public.productos add column if not exists nota_garantia text not null default '';
alter table public.productos add column if not exists maneja_inventario boolean not null default true;
alter table public.productos add column if not exists imagen_url text not null default '';           -- «Dirección de imagen»
alter table public.productos add column if not exists margen numeric(6, 2) check (margen is null or (margen >= 0 and margen < 1000));
alter table public.productos add column if not exists precio_mayor int check (precio_mayor is null or precio_mayor >= 0);
alter table public.productos add column if not exists stock_minimo int not null default 0 check (stock_minimo >= 0);
alter table public.productos add column if not exists bodegas jsonb not null default '[]';           -- [{bodega, stock, minimo}] además del punto de venta
alter table public.productos add column if not exists caracteristicas jsonb not null default '[]';   -- [{caracteristica, valor}]
alter table public.productos add column if not exists imeis text[] not null default '{}';
alter table public.productos add column if not exists lotes jsonb not null default '[]';              -- [{numero, vence, cantidad}]

-- Si el producto no maneja inventario, no se cuentan existencias.
update public.productos set maneja_inventario = existencias is not null where maneja_inventario and existencias is null;

-- La tienda en línea solo muestra lo que está activo y marcado para vender en línea.
drop policy if exists "ver productos" on public.productos;
create policy "ver productos" on public.productos for select using ((activo and en_linea) or public.es_personal());

-- Columnas que puede leer el público (sin costo, margen, IMEI ni lotes).
revoke select on public.productos from anon;
grant select (id, nombre, categoria_id, descripcion, referencia, precio, cantidad_minima, multiplo, existencias, agotado, activo,
              destacado, imagen, orden, creado_en, actualizado_en, codigo_barras, unidad, imagen_url, en_linea, precio_mayor,
              caracteristicas, nota_garantia)
  on public.productos to anon;

-- Un vendedor tampoco puede cambiar los datos nuevos de la ficha.
create or replace function public.proteger_producto()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  if current_user in ('anon', 'authenticated') and not public.es_admin() then
    if (to_jsonb(new) - 'existencias' - 'agotado' - 'actualizado_en' - 'bodegas' - 'lotes')
       is distinct from (to_jsonb(old) - 'existencias' - 'agotado' - 'actualizado_en' - 'bodegas' - 'lotes') then
      raise exception 'Solo un administrador puede cambiar estos datos del producto';
    end if;
  end if;
  return new;
end $$;

-- Generar un código de barras EAN-13 que no tenga otro producto (prefijo 770 de Colombia).
create or replace function public.generar_codigo_barras()
returns text language plpgsql security definer set search_path = public as $$
declare v_base text; v_suma int; v_codigo text; i int;
begin
  perform public.exigir_admin();
  loop
    v_base := '770' || lpad(floor(random() * 1000000000)::bigint::text, 9, '0');
    v_suma := 0;
    for i in 1..12 loop
      v_suma := v_suma + substr(v_base, i, 1)::int * case when i % 2 = 0 then 3 else 1 end;
    end loop;
    v_codigo := v_base || ((10 - v_suma % 10) % 10)::text;
    exit when not exists (select 1 from public.productos where codigo_barras = v_codigo);
  end loop;
  return v_codigo;
end $$;

revoke all on function public.generar_codigo_barras() from public, anon;
grant execute on function public.generar_codigo_barras() to authenticated;
