"use client";

import Image from "next/image";
import { ImagePlus, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { FOTOS_BUCKET, supabase, urlFoto } from "@/lib/supabase";
import { formatoPesos, type Categoria, type Producto } from "@/lib/tienda";
import { CategoryIcon } from "../category-icon";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

const nuevoProducto: Omit<Producto, "id"> = {
  nombre: "",
  categoria_id: null,
  descripcion: "",
  referencia: "",
  precio: null,
  cantidad_minima: 1,
  multiplo: 1,
  existencias: null,
  agotado: false,
  activo: true,
  destacado: false,
  imagen: null,
  orden: 0,
};

export function ProductosPanel({ esAdmin }: { esAdmin: boolean }) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [editando, setEditando] = useState<Producto | Omit<Producto, "id"> | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("productos").select("*").order("orden").order("nombre"),
      supabase.from("categorias").select("*").order("orden"),
    ]).then(([p, c]) => {
      if (p.error) setError(p.error.message);
      setProductos((p.data as Producto[]) ?? []);
      setCategorias((c.data as Categoria[]) ?? []);
    });
  }, [version]);

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return q ? productos.filter((p) => `${p.nombre} ${p.referencia}`.toLowerCase().includes(q)) : productos;
  }, [productos, busqueda]);

  async function alternar(p: Producto, campoBool: "agotado" | "activo") {
    const { error: err } = await supabase.from("productos").update({ [campoBool]: !p[campoBool] }).eq("id", p.id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold">Productos</h1>
          <p className="text-[14px] text-body">{productos.length} productos en el catálogo</p>
        </div>
        {esAdmin && (
          <Boton onClick={() => setEditando({ ...nuevoProducto, orden: productos.length + 1 })}>
            <Plus className="size-4" />
            Nuevo producto
          </Boton>
        )}
      </div>

      <label className="mt-5 flex max-w-[420px] items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-sm">
        <Search className="size-4 text-body" />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o referencia"
          aria-label="Buscar productos"
          className="flex-1 bg-transparent text-[14px] outline-none"
        />
      </label>

      {error && (
        <div className="mt-4">
          <Aviso>{error}</Aviso>
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {lista.map((p) => {
          const foto = urlFoto(p.imagen);
          return (
            <li key={p.id} className={cn("flex flex-wrap items-center gap-3 rounded-[16px] bg-white p-3 shadow-[0_2px_10px_rgba(42,42,42,0.05)]", !p.activo && "opacity-60")}>
              <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-plum-soft text-plum">
                {foto ? (
                  <Image src={foto} alt="" fill unoptimized sizes="56px" className="object-cover" />
                ) : (
                  <CategoryIcon categoria={p.categoria_id} className="size-7" strokeWidth={1.4} />
                )}
              </div>
              <div className="min-w-[160px] flex-1">
                <p className="font-semibold">{p.nombre}</p>
                <p className="text-[13px] text-body">
                  {categorias.find((c) => c.id === p.categoria_id)?.nombre ?? "Sin categoría"}
                  {p.referencia && ` · Ref. ${p.referencia}`}
                  {p.existencias !== null && ` · ${p.existencias} en existencia`}
                </p>
              </div>
              <span className="w-[110px] text-right font-semibold">{p.precio !== null ? formatoPesos(p.precio) : "Consultar"}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => alternar(p, "agotado")}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold",
                    p.agotado ? "bg-ink text-white" : "bg-mint text-teal",
                  )}
                  title="Cambiar disponibilidad"
                >
                  {p.agotado ? "Agotado" : "Disponible"}
                </button>
                {esAdmin && (
                  <button
                    type="button"
                    onClick={() => alternar(p, "activo")}
                    className={cn("cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold", p.activo ? "bg-black/5" : "bg-plum-soft text-plum")}
                    title="Mostrar u ocultar en la tienda"
                  >
                    {p.activo ? "Visible" : "Oculto"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditando(p)}
                  aria-label={`Editar ${p.nombre}`}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/5 hover:bg-mint"
                >
                  <Pencil className="size-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {editando && (
        <EditorProducto
          producto={editando}
          categorias={categorias}
          esAdmin={esAdmin}
          alCerrar={() => setEditando(null)}
          alGuardar={() => {
            setEditando(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

function EditorProducto({
  producto,
  categorias,
  esAdmin,
  alCerrar,
  alGuardar,
}: {
  producto: Producto | Omit<Producto, "id">;
  categorias: Categoria[];
  esAdmin: boolean;
  alCerrar: () => void;
  alGuardar: () => void;
}) {
  const id = "id" in producto ? producto.id : null;
  const [p, setP] = useState(producto);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(urlFoto(producto.imagen));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const soloLectura = !esAdmin;

  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => setP((actual) => ({ ...actual, [k]: v }));
  const numero = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v))));

  function elegirFoto(f: File | undefined) {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      setError("La foto pesa más de 5 MB.");
      return;
    }
    setArchivo(f);
    setVistaPrevia(URL.createObjectURL(f));
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    let imagen = p.imagen;
    if (archivo) {
      const ext = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
      const ruta = `${crypto.randomUUID()}.${ext}`;
      const { error: errFoto } = await supabase.storage.from(FOTOS_BUCKET).upload(ruta, archivo, { contentType: archivo.type });
      if (errFoto) {
        setError(`No se pudo subir la foto: ${errFoto.message}`);
        setGuardando(false);
        return;
      }
      if (p.imagen) await supabase.storage.from(FOTOS_BUCKET).remove([p.imagen]);
      imagen = ruta;
    }
    const datos = esAdmin ? { ...p, imagen } : { existencias: p.existencias, agotado: p.agotado };
    if ("id" in datos) delete (datos as Partial<Producto>).id;
    const { error: err } = id
      ? await supabase.from("productos").update(datos).eq("id", id)
      : await supabase.from("productos").insert(datos);
    setGuardando(false);
    if (err) setError(err.message);
    else alGuardar();
  }

  async function borrar() {
    if (!id || !window.confirm(`¿Borrar "${p.nombre}"? Los pedidos anteriores lo conservan.`)) return;
    const { error: err } = await supabase.from("productos").delete().eq("id", id);
    if (err) return setError(err.message);
    if (p.imagen) await supabase.storage.from(FOTOS_BUCKET).remove([p.imagen]);
    alGuardar();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={alCerrar}>
      <form
        onSubmit={guardar}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={id ? "Editar producto" : "Nuevo producto"}
        className="h-full w-full max-w-[560px] overflow-y-auto bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold">{id ? "Editar producto" : "Nuevo producto"}</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-mint">
            <X className="size-5" />
          </button>
        </div>
        {soloLectura && <p className="mt-2 text-[13px] text-body">Como vendedor puedes cambiar existencias y disponibilidad.</p>}

        <div className="mt-5 flex items-center gap-4">
          <div className="relative flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-plum-soft text-plum">
            {vistaPrevia ? (
              <Image src={vistaPrevia} alt="" fill unoptimized sizes="112px" className="object-cover" />
            ) : (
              <CategoryIcon categoria={p.categoria_id} className="size-12" strokeWidth={1.3} />
            )}
          </div>
          {esAdmin && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-teal px-4 py-2 text-[14px] font-semibold text-teal hover:bg-mint">
              <ImagePlus className="size-4" />
              {vistaPrevia ? "Cambiar foto" : "Subir foto"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => elegirFoto(e.target.files?.[0])} />
            </label>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-[14px] font-semibold sm:col-span-2">
            Nombre *
            <input required disabled={soloLectura} value={p.nombre} onChange={(e) => set("nombre", e.target.value)} className={campo} />
          </label>
          <label className="text-[14px] font-semibold">
            Categoría
            <select
              disabled={soloLectura}
              value={p.categoria_id ?? ""}
              onChange={(e) => set("categoria_id", e.target.value || null)}
              className={campo}
            >
              <option value="">Sin categoría</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[14px] font-semibold">
            Referencia
            <input disabled={soloLectura} value={p.referencia} onChange={(e) => set("referencia", e.target.value)} className={campo} />
          </label>
          <label className="text-[14px] font-semibold sm:col-span-2">
            Descripción
            <input disabled={soloLectura} value={p.descripcion} onChange={(e) => set("descripcion", e.target.value)} className={campo} />
          </label>
          <label className="text-[14px] font-semibold">
            Precio por unidad (COP)
            <input
              type="number"
              min={0}
              disabled={soloLectura}
              value={p.precio ?? ""}
              onChange={(e) => set("precio", numero(e.target.value))}
              placeholder="Vacío = consultar precio"
              className={campo}
            />
          </label>
          <label className="text-[14px] font-semibold">
            Existencias
            <input
              type="number"
              min={0}
              value={p.existencias ?? ""}
              onChange={(e) => set("existencias", numero(e.target.value))}
              placeholder="Vacío = no se controla"
              className={campo}
            />
          </label>
          <label className="text-[14px] font-semibold">
            Cantidad mínima
            <input
              type="number"
              min={1}
              required
              disabled={soloLectura}
              value={p.cantidad_minima}
              onChange={(e) => set("cantidad_minima", Math.max(1, Number(e.target.value) || 1))}
              className={campo}
            />
          </label>
          <label className="text-[14px] font-semibold">
            Se vende de a (unidades)
            <input
              type="number"
              min={1}
              required
              disabled={soloLectura}
              value={p.multiplo}
              onChange={(e) => set("multiplo", Math.max(1, Number(e.target.value) || 1))}
              className={campo}
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={p.agotado} onChange={(e) => set("agotado", e.target.checked)} className="size-4 accent-teal" />
            Agotado
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" disabled={soloLectura} checked={p.activo} onChange={(e) => set("activo", e.target.checked)} className="size-4 accent-teal" />
            Visible en la tienda
          </label>
        </div>

        {error && (
          <div className="mt-4">
            <Aviso>{error}</Aviso>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <Boton type="submit" disabled={guardando}>
            {guardando && <Loader2 className="size-4 animate-spin" />}
            Guardar
          </Boton>
          <Boton type="button" variante="suave" onClick={alCerrar}>
            Cancelar
          </Boton>
          {esAdmin && id && (
            <Boton type="button" variante="peligro" onClick={borrar} className="ml-auto">
              <Trash2 className="size-4" />
              Borrar
            </Boton>
          )}
        </div>
        <Tarjeta className="mt-6 bg-mint text-[13px] text-body shadow-none">
          Ejemplo: tapas que se venden de 100 en 100 → cantidad mínima 100, se vende de a 100. Si dejas el precio vacío, la tienda muestra
          “Consultar precio” y el pedido queda con precio a confirmar.
        </Tarjeta>
      </form>
    </div>
  );
}
