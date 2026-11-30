"use client";

import Image from "next/image";
import { CloudUpload, Download, ImagePlus, Loader2, RefreshCw, RotateCcw, Search, SquarePen, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { FOTOS_BUCKET, supabase, urlFoto } from "@/lib/supabase";
import { formatoPesos, type Categoria, type Producto } from "@/lib/tienda";
import { CategoryIcon } from "../category-icon";
import { Aviso, Boton, campo, Tarjeta } from "./ui";
import { aNumero, BotonBarra, descargarCSV, Encabezado, EstadoTexto, Filtro, leerCSV, Paginacion, Tabla } from "./tabla";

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
  codigo_barras: "",
  costo: null,
};

const POR_PAGINA = 10;

export function ProductosPanel({ esAdmin }: { esAdmin: boolean }) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [mostrar, setMostrar] = useState<"activos" | "inactivos" | "bajo" | "todos">("activos");
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<Producto | Omit<Producto, "id"> | null>(null);
  const [version, setVersion] = useState(0);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("productos").select("*").order("nombre"),
      supabase.from("categorias").select("*").order("orden"),
    ]).then(([p, c]) => {
      if (p.error) setMensaje({ tipo: "error", texto: p.error.message });
      setProductos((p.data as Producto[]) ?? []);
      setCategorias((c.data as Categoria[]) ?? []);
    });
  }, [version]);

  const nombreCategoria = (id: string | null) => categorias.find((c) => c.id === id)?.nombre ?? "Sin categoría";

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoria !== "todas" && p.categoria_id !== categoria) return false;
      if (mostrar === "activos" && !p.activo) return false;
      if (mostrar === "inactivos" && p.activo) return false;
      if (mostrar === "bajo" && !(p.agotado || (p.existencias !== null && p.existencias <= Math.max(p.cantidad_minima, 5)))) return false;
      return !q || `${p.nombre} ${p.referencia} ${p.codigo_barras}`.toLowerCase().includes(q);
    });
  }, [productos, busqueda, categoria, mostrar]);

  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const visibles = lista.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  async function alternarActivo(p: Producto) {
    if (p.activo && !window.confirm(`¿Desactivar "${p.nombre}"? Deja de verse en la tienda.`)) return;
    const { error: err } = await supabase.from("productos").update({ activo: !p.activo }).eq("id", p.id);
    if (err) setMensaje({ tipo: "error", texto: err.message });
    else setVersion((v) => v + 1);
  }

  async function importar(f: File | undefined) {
    if (!f) return;
    const filas = leerCSV(await f.text()).map((r) => ({
      nombre: r.nombre ?? r.producto ?? "",
      codigo_barras: r.codigo_de_barras ?? r.codigo ?? r.codigo_barras ?? "",
      categoria: r.categoria ?? "",
      stock: aNumero(r.stock ?? r.existencias),
      valor_compra: aNumero(r.valor_de_compra ?? r.valor_compra ?? r.costo),
      valor_venta: aNumero(r.valor_de_venta ?? r.valor_venta ?? r.precio),
    }));
    if (archivo.current) archivo.current.value = "";
    if (filas.length === 0) return setMensaje({ tipo: "error", texto: "El archivo no tiene filas. Revisa que la primera fila tenga los títulos." });
    const { data, error: err } = await supabase.rpc("importar_productos", { filas });
    if (err) return setMensaje({ tipo: "error", texto: `No se pudo importar: ${err.message}` });
    const r = data as { creados: number; actualizados: number };
    setMensaje({ tipo: "ok", texto: `Lista importada: ${r.creados} productos nuevos y ${r.actualizados} actualizados.` });
    setVersion((v) => v + 1);
  }

  function exportar() {
    descargarCSV("productos.csv", [
      ["Código de barras", "Nombre", "Categoría", "Stock", "Valor de compra", "Valor de venta", "Estado"],
      ...lista.map((p) => [p.codigo_barras, p.nombre, nombreCategoria(p.categoria_id), p.existencias ?? "", p.costo ?? "", p.precio ?? "", p.activo ? "Activo" : "Inactivo"]),
    ]);
  }

  return (
    <div>
      <Encabezado titulo="Listado de productos" subtitulo="Inventario de la tienda" />
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3 lg:gap-5">
          <Filtro etiqueta="Categoría" className="w-full sm:w-[220px]">
            <select value={categoria} onChange={(e) => { setCategoria(e.target.value); setPagina(1); }} className={campo}>
              <option value="todas">Todas</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </Filtro>
          <Filtro etiqueta="Mostrar" className="w-full sm:w-[200px]">
            <select value={mostrar} onChange={(e) => { setMostrar(e.target.value as typeof mostrar); setPagina(1); }} className={campo}>
              <option value="activos">Activos</option>
              <option value="inactivos">Inactivos</option>
              <option value="bajo">Bajo el mínimo / agotados</option>
              <option value="todos">Todos</option>
            </select>
          </Filtro>
          {esAdmin && (
            <label>
              <BotonBarra texto="Importar productos" Icono={CloudUpload} as="span" />
              <input ref={archivo} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => importar(e.target.files?.[0])} />
            </label>
          )}
          <BotonBarra texto="Exportar a Excel" Icono={Download} onClick={exportar} />
          <BotonBarra texto="Actualizar" Icono={RefreshCw} onClick={() => setVersion((v) => v + 1)} />
          <div className="ml-auto flex w-full gap-2 sm:w-auto">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border-2 border-black/10 bg-white px-3 sm:w-[280px]">
              <Search className="size-4 shrink-0 text-body" />
              <input
                value={busqueda}
                onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
                placeholder="Buscar por nombre o código"
                aria-label="Buscar productos"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none"
              />
            </label>
            {esAdmin && (
              <button
                type="button"
                onClick={() => setEditando({ ...nuevoProducto, orden: productos.length + 1 })}
                className="cursor-pointer rounded-[12px] bg-plum px-5 text-[15px] font-bold text-white hover:bg-plum-dark"
              >
                Nuevo
              </button>
            )}
          </div>
        </div>
        {mensaje && (
          <div className="mt-4">
            <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>
          </div>
        )}

        <div className="mt-4">
          <Tabla
            vacio={busqueda ? `No hay productos con «${busqueda}»` : "No se encontraron productos"}
            columnas={[
              { titulo: "Item", className: "w-[60px]" },
              { titulo: "Código de barras" },
              { titulo: "Nombre", className: "min-w-[220px]" },
              { titulo: "Stock" },
              { titulo: "Valor de compra" },
              { titulo: "Valor de venta" },
              { titulo: "Categoría" },
              { titulo: "Estado" },
              { titulo: "Acciones" },
            ]}
          >
            {visibles.map((p, i) => {
              const foto = urlFoto(p.imagen);
              const bajo = p.existencias !== null && p.existencias <= Math.max(p.cantidad_minima, 5);
              return (
                <tr key={p.id} className={cn(!p.activo && "opacity-60")}>
                  <td className="text-center">{(paginaActual - 1) * POR_PAGINA + i + 1}</td>
                  <td className="text-center font-mono text-[13px]">{p.codigo_barras || "—"}</td>
                  <td>
                    <span className="flex items-center gap-2">
                      <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-plum-soft text-plum">
                        {foto ? <Image src={foto} alt="" fill unoptimized sizes="32px" className="object-cover" /> : <CategoryIcon categoria={p.categoria_id} className="size-4" />}
                      </span>
                      <span>
                        {p.nombre}
                        {p.agotado && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">Agotado</span>}
                      </span>
                    </span>
                  </td>
                  <td className={cn("text-right whitespace-nowrap", bajo && "font-semibold text-plum")}>{p.existencias === null ? "—" : `${p.existencias} und`}</td>
                  <td className="text-right">{p.costo != null ? formatoPesos(p.costo).replace("$", "").trim() : "—"}</td>
                  <td className="text-right">{p.precio !== null ? formatoPesos(p.precio).replace("$", "").trim() : "Consultar"}</td>
                  <td className="text-center">{nombreCategoria(p.categoria_id)}</td>
                  <td className="text-center"><EstadoTexto activo={p.activo} /></td>
                  <td>
                    <span className="flex justify-center gap-1">
                      <button type="button" onClick={() => setEditando(p)} aria-label={`Editar ${p.nombre}`} title="Editar" className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-teal hover:bg-mint">
                        <SquarePen className="size-[18px]" />
                      </button>
                      {esAdmin && (
                        <button
                          type="button"
                          onClick={() => alternarActivo(p)}
                          aria-label={p.activo ? `Desactivar ${p.nombre}` : `Reactivar ${p.nombre}`}
                          title={p.activo ? "Desactivar" : "Reactivar"}
                          className={cn("flex size-8 cursor-pointer items-center justify-center rounded-[8px]", p.activo ? "text-plum hover:bg-plum-soft" : "text-leaf hover:bg-mint")}
                        >
                          {p.activo ? <Trash2 className="size-[18px]" /> : <RotateCcw className="size-[18px]" />}
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </Tabla>
          <Paginacion pagina={paginaActual} total={lista.length} porPagina={POR_PAGINA} etiqueta="productos" alCambiar={setPagina} />
        </div>
        {esAdmin && (
          <p className="mt-3 text-[12px] text-body">
            Para importar, usa un archivo CSV con los títulos: Nombre, Código de barras, Categoría, Stock, Valor de compra, Valor de venta. Si el
            producto ya existe (mismo código o nombre) se actualiza.
          </p>
        )}
      </Tarjeta>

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
          <label className="text-[14px] font-semibold">
            Código de barras
            <input
              disabled={soloLectura}
              value={p.codigo_barras}
              onChange={(e) => set("codigo_barras", e.target.value.trim())}
              placeholder="Escanéalo o escríbelo"
              className={campo}
            />
          </label>
          <label className="text-[14px] font-semibold">
            Valor de compra (COP)
            <input
              type="number"
              min={0}
              disabled={soloLectura}
              value={p.costo ?? ""}
              onChange={(e) => set("costo", numero(e.target.value))}
              placeholder="Lo que te cuesta"
              className={campo}
            />
          </label>
          <label className="text-[14px] font-semibold sm:col-span-2">
            Descripción
            <input disabled={soloLectura} value={p.descripcion} onChange={(e) => set("descripcion", e.target.value)} className={campo} />
          </label>
          <label className="text-[14px] font-semibold">
            Valor de venta por unidad (COP)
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
