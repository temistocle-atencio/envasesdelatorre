"use client";

import Image from "next/image";
import { Loader2, Plus, RotateCw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cn } from "@/lib/utils";
import { FOTOS_BUCKET, supabase, urlFoto } from "@/lib/supabase";
import { formatoPesos, type Categoria, type Producto } from "@/lib/tienda";
import { CodigoBarras, esEan13, imprimirEtiqueta } from "./codigo-barras";
import { aNumero, BotonBarra, descargarCSV, Encabezado, EstadoTexto, Exportar, Filtro, imprimirTabla, leerCSV, Paginacion, PorPagina, Tabla } from "./tabla";
import { area, Aviso, Boton, Capa, campo, etiqueta, Icono, Interruptor, Tarjeta } from "./ui";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const UNIDADES = ["Unidad", "Caja", "Paquete", "Docena", "Libra", "Kilo", "Litro", "Metro"];
const abreviatura = (u?: string) => ({ Unidad: "und", Caja: "cja", Paquete: "paq", Docena: "doc", Libra: "lb", Kilo: "kg", Litro: "L", Metro: "m" })[u ?? "Unidad"] ?? "und";
const pesos = (v: number) => formatoPesos(v).replace("$", "").trim();

const nuevoProducto: Omit<Producto, "id"> = {
  nombre: "",
  categoria_id: null,
  descripcion: "",
  referencia: "",
  precio: null,
  cantidad_minima: 1,
  multiplo: 1,
  existencias: 0,
  agotado: false,
  activo: true,
  destacado: false,
  imagen: null,
  orden: 0,
  codigo_barras: "",
  costo: null,
  tipo: "producto",
  en_linea: true,
  unidad: "Unidad",
  impuesto: 0,
  vence: null,
  nota_garantia: "",
  maneja_inventario: true,
  imagen_url: "",
  margen: null,
  precio_mayor: null,
  stock_minimo: 0,
  bodegas: [],
  caracteristicas: [],
  imeis: [],
  lotes: [],
};

export function ProductosPanel({ esAdmin }: { esAdmin: boolean }) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [mostrar, setMostrar] = useState<"activos" | "inactivos" | "bajo" | "todos">("activos");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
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

  const nombreCategoria = (id: string | null) => categorias.find((c) => c.id === id)?.nombre ?? "—";
  const bajoMinimo = (p: Producto) => p.maneja_inventario !== false && p.existencias !== null && p.existencias <= (p.stock_minimo ?? 0);

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoria !== "todas" && p.categoria_id !== categoria) return false;
      if (mostrar === "activos" && !p.activo) return false;
      if (mostrar === "inactivos" && p.activo) return false;
      if (mostrar === "bajo" && !(p.activo && (p.agotado || bajoMinimo(p)))) return false;
      return !q || `${p.nombre} ${p.referencia} ${p.codigo_barras}`.toLowerCase().includes(q);
    });
  }, [productos, busqueda, categoria, mostrar]);

  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / porPagina)));
  const visibles = lista.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);
  const bajos = productos.filter((p) => p.activo && bajoMinimo(p)).length;

  async function alternarActivo(p: Producto) {
    if (p.activo && !window.confirm(`¿Desactivar «${p.nombre}»? Deja de salir en Vender y en la tienda en línea.`)) return;
    const { error: err } = await supabase.from("productos").update({ activo: !p.activo }).eq("id", p.id);
    if (err) setMensaje({ tipo: "error", texto: p.activo ? "No se pudo desactivar" : "No se pudo reactivar" });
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
    if (filas.length === 0) return setMensaje({ tipo: "error", texto: "No se guardó nada de la lista: la primera fila debe tener los títulos." });
    const { data, error: err } = await supabase.rpc("importar_productos", { filas });
    if (err) return setMensaje({ tipo: "error", texto: `No se pudo importar: ${err.message}` });
    const r = data as { creados: number; actualizados: number };
    setMensaje({ tipo: "ok", texto: `Lista importada: ${r.creados} productos nuevos y ${r.actualizados} actualizados.` });
    setVersion((v) => v + 1);
  }

  const encabezados = ["Item", "Código de barras", "Nombre", "Stock", "Valor de compra", "Valor de venta", "Categoría", "Estado"];
  const filasExportar = () =>
    lista.map((p, i) => [
      i + 1,
      p.codigo_barras,
      p.nombre,
      p.maneja_inventario === false || p.existencias === null ? "—" : `${p.existencias} ${abreviatura(p.unidad)}`,
      p.costo ?? "",
      p.precio ?? "",
      nombreCategoria(p.categoria_id),
      p.activo ? "Activo" : "Inactivo",
    ]);

  return (
    <div>
      <Encabezado
        titulo="Listado de productos"
        izquierda={
          <PorPagina
            valor={porPagina}
            alCambiar={(n) => {
              setPorPagina(n);
              setPagina(1);
            }}
          />
        }
      >
        <Exportar alExcel={() => descargarCSV("productos.csv", [encabezados, ...filasExportar()])} alPdf={() => imprimirTabla("Listado de productos", encabezados, filasExportar())} />
      </Encabezado>

      <Tarjeta className="p-4">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <Filtro etiqueta="Categoría" className="w-full sm:w-[220px]">
            <select value={categoria} onChange={(e) => { setCategoria(e.target.value); setPagina(1); }} className={cn(campo, "mt-2")}>
              <option value="todas">Todas</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Filtro>
          <Filtro etiqueta="Mostrar" className="w-full sm:w-[220px]">
            <select value={mostrar} onChange={(e) => { setMostrar(e.target.value as typeof mostrar); setPagina(1); }} className={cn(campo, "mt-2")}>
              <option value="activos">Activos</option>
              <option value="inactivos">Desactivados</option>
              <option value="bajo">{`Bajo el mínimo (${bajos})`}</option>
              <option value="todos">Todos</option>
            </select>
          </Filtro>
          <div className="flex items-end gap-6 sm:ml-[60px]">
            {esAdmin && (
              <label title="Importar productos desde Excel (CSV)">
                <BotonBarra texto={"Importar\nproductos"} icono={<Icono nombre="subir" tam={28} className="text-p-primario" />} as="span" />
                <input ref={archivo} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => importar(e.target.files?.[0])} />
              </label>
            )}
            <BotonBarra texto="Actualizar" icono={<RotateCw className="size-[30px] text-p-primario" strokeWidth={2.4} />} onClick={() => setVersion((v) => v + 1)} />
          </div>
          <div className="flex w-full gap-2.5 sm:ml-auto sm:w-auto">
            <input
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
              placeholder="Buscar por nombre o código"
              aria-label="Buscar por nombre o código"
              className={cn(campo, "mt-0 h-10 w-full sm:w-[280px]")}
            />
            {esAdmin && (
              <Boton variante="acento" className="h-[42px] px-4 text-[15px]" onClick={() => setEditando({ ...nuevoProducto, orden: productos.length + 1 })} title="Crear un producto (Ctrl+N)">
                Nuevo
              </Boton>
            )}
          </div>
        </div>
        {mensaje && (
          <div className="mt-3">
            <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>
          </div>
        )}

        <div className="mt-3">
          <Tabla
            alto="min-h-[558px]"
            vacio={busqueda ? `No hay productos con «${busqueda}»` : "No se encontraron productos"}
            vacioDetalle={busqueda ? "Revise lo que escribió o busque por el código de barras." : "Cree el primero con «Nuevo» o importe la lista desde Excel."}
            columnas={[
              { titulo: "Item", className: "w-[54px]" },
              { titulo: "Código de barras", className: "w-[142px]" },
              { titulo: "Nombre", className: "min-w-[240px]" },
              { titulo: "Stock", className: "w-[107px]" },
              { titulo: "Valor de compra", className: "w-[116px]" },
              { titulo: "Valor de venta", className: "w-[115px]" },
              { titulo: "Categoría", className: "w-[133px]" },
              { titulo: "Estado", className: "w-[89px]" },
              { titulo: "Acciones", className: "w-[100px]" },
            ]}
          >
            {visibles.map((p, i) => (
              <tr key={p.id}>
                <td className="text-center">{(paginaActual - 1) * porPagina + i + 1}</td>
                <td className="text-center">{p.codigo_barras || "—"}</td>
                <td>
                  {p.nombre}
                  {p.agotado && <span className="ml-2 text-[12px] font-semibold text-p-error">Agotado</span>}
                </td>
                <td className={cn("text-right whitespace-nowrap", bajoMinimo(p) && p.activo && "font-semibold text-p-error")}>
                  {p.maneja_inventario === false || p.existencias === null ? "—" : `${p.existencias.toLocaleString("es-CO")} ${abreviatura(p.unidad)}`}
                </td>
                <td className="text-right">{p.costo != null ? pesos(p.costo) : "—"}</td>
                <td className="text-right">{p.precio !== null ? pesos(p.precio) : "—"}</td>
                <td className="text-center">{nombreCategoria(p.categoria_id)}</td>
                <td className="text-center">
                  <EstadoTexto activo={p.activo} />
                </td>
                <td>
                  <span className="flex items-center justify-center gap-3">
                    <button type="button" onClick={() => setEditando(p)} aria-label={`Editar ${p.nombre}`} title={`Editar  ·  ${p.nombre}`} className="cursor-pointer text-[#3d4651] hover:text-p-primario">
                      <Icono nombre="editar" tam={19} />
                    </button>
                    {esAdmin &&
                      (p.activo ? (
                        <button type="button" onClick={() => alternarActivo(p)} aria-label={`Desactivar ${p.nombre}`} title="Desactivar" className="cursor-pointer text-[#e57373] hover:text-p-error">
                          <Icono nombre="basura" tam={19} />
                        </button>
                      ) : (
                        <button type="button" onClick={() => alternarActivo(p)} aria-label={`Reactivar ${p.nombre}`} title="Reactivar" className="cursor-pointer text-p-exito">
                          <RotateCw className="size-[17px]" strokeWidth={2.2} />
                        </button>
                      ))}
                  </span>
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion pagina={paginaActual} total={lista.length} porPagina={porPagina} etiqueta="productos" alCambiar={setPagina} />
        </div>
      </Tarjeta>

      {editando && (
        <FichaProducto
          producto={editando}
          categorias={categorias}
          esAdmin={esAdmin}
          alCerrar={() => setEditando(null)}
          alCrearCategoria={(c) => setCategorias((l) => [...l, c])}
          alGuardar={(texto) => {
            setEditando(null);
            setMensaje({ tipo: "ok", texto });
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Ficha del producto: los mismos campos y en el mismo orden que «Nuevo producto» del escritorio.
// ------------------------------------------------------------------------------------------------

function FichaProducto({
  producto,
  categorias,
  esAdmin,
  alCerrar,
  alGuardar,
  alCrearCategoria,
}: {
  producto: Producto | Omit<Producto, "id">;
  categorias: Categoria[];
  esAdmin: boolean;
  alCerrar: () => void;
  alGuardar: (mensaje: string) => void;
  alCrearCategoria: (c: Categoria) => void;
}) {
  const id = "id" in producto ? producto.id : null;
  const [p, setP] = useState({ ...nuevoProducto, ...producto });
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<string | null>(urlFoto(producto.imagen, producto.imagen_url));
  const [arrastrando, setArrastrando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nuevaCategoria, setNuevaCategoria] = useState<string | null>(null);
  const [caracterizar, setCaracterizar] = useState((producto.caracteristicas ?? []).length > 0);
  const [conImei, setConImei] = useState((producto.imeis ?? []).length > 0);
  const [conLotes, setConLotes] = useState((producto.lotes ?? []).length > 0);
  const [conMargen, setConMargen] = useState(producto.margen != null);
  const [imeiTexto, setImeiTexto] = useState((producto.imeis ?? []).join("\n"));
  const selector = useRef<HTMLInputElement>(null);
  const barras = useRef<HTMLDivElement>(null);
  const soloLectura = !esAdmin;

  const set = <K extends keyof typeof p>(k: K, v: (typeof p)[K]) => setP((a) => ({ ...a, [k]: v }));
  const numero = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v.replace(/\D/g, "")))));
  const precioCalculado = conMargen && p.costo != null && p.margen != null ? Math.round(p.costo * (1 + Number(p.margen) / 100)) : null;
  const sumaLotes = (p.lotes ?? []).reduce((s, l) => s + (Number(l.cantidad) || 0), 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [alCerrar]);

  function elegirFoto(f: File | undefined) {
    if (!f) return;
    if (!["image/jpeg", "image/png"].includes(f.type)) return setError("Esa no es una imagen JPG o PNG");
    if (f.size > 1024 * 1024) return setError("La foto pesa más de 1 MB. Escoja una más liviana.");
    setError(null);
    setArchivo(f);
    setVista(URL.createObjectURL(f));
  }

  async function generar() {
    const { data, error: err } = await supabase.rpc("generar_codigo_barras");
    if (err) return setError("No se pudo generar un código. Intente otra vez.");
    set("codigo_barras", data as string);
  }

  function imprimir() {
    if (!p.codigo_barras) return setError("Primero escriba o genere el código.");
    const svg = renderToStaticMarkup(<CodigoBarras codigo={p.codigo_barras} />);
    imprimirEtiqueta(p.nombre || "Producto", (precioCalculado ?? p.precio) != null ? formatoPesos((precioCalculado ?? p.precio) as number) : "", p.codigo_barras, svg);
  }

  async function crearCategoria() {
    const nombre = (nuevaCategoria ?? "").trim();
    if (nombre.length < 2) return;
    const idCat = nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const { data, error: err } = await supabase.from("categorias").insert({ id: idCat, nombre, orden: categorias.length + 1 }).select().single();
    if (err) return setError(err.code === "23505" ? `Ya existe la categoría «${nombre}»` : err.message);
    alCrearCategoria(data as Categoria);
    set("categoria_id", idCat);
    setNuevaCategoria(null);
  }

  async function guardar() {
    setError(null);
    if (p.nombre.trim().length < 2) return setError("Escriba el nombre del producto");
    if (conMargen && (p.margen == null || p.costo == null)) return setError("Escriba el margen de utilidad (%) o apague «¿Precio por margen de utilidad?»");
    if (p.codigo_barras && /^\d{13}$/.test(p.codigo_barras) && !esEan13(p.codigo_barras)) return setError(`Revise el código ${p.codigo_barras}: el último número no cuadra`);
    if (p.imagen_url && !/^https?:\/\//.test(p.imagen_url)) return setError("La dirección de imagen debe empezar por http:// o https://");
    const imeis = conImei ? imeiTexto.split(/\s+/).filter(Boolean) : [];
    const malo = imeis.find((x) => !/^\d{15}$/.test(x));
    if (malo) return setError(`El IMEI ${malo} no tiene 15 números (marque *#06# en el celular para verlo).`);
    if (conLotes && p.maneja_inventario && sumaLotes > (p.existencias ?? 0)) return setError(`Los lotes suman ${sumaLotes} y en el punto de venta hay ${p.existencias ?? 0}. Revise las cantidades de los lotes.`);

    setGuardando(true);
    let imagen = p.imagen;
    if (archivo) {
      const ext = archivo.type === "image/png" ? "png" : "jpg";
      const ruta = `${crypto.randomUUID()}.${ext}`;
      const { error: errFoto } = await supabase.storage.from(FOTOS_BUCKET).upload(ruta, archivo, { contentType: archivo.type });
      if (errFoto) {
        setGuardando(false);
        return setError(`No se pudo subir la foto: ${errFoto.message}`);
      }
      if (p.imagen && !/^https?:/.test(p.imagen)) await supabase.storage.from(FOTOS_BUCKET).remove([p.imagen]);
      imagen = ruta;
    }
    const datos: Partial<Producto> = esAdmin
      ? {
          ...p,
          imagen,
          precio: precioCalculado ?? p.precio,
          margen: conMargen ? p.margen : null,
          existencias: p.maneja_inventario ? (p.existencias ?? 0) : null,
          caracteristicas: caracterizar ? (p.caracteristicas ?? []).filter((c) => c.caracteristica.trim()) : [],
          imeis,
          lotes: conLotes ? (p.lotes ?? []).filter((l) => l.numero.trim()) : [],
          bodegas: (p.bodegas ?? []).filter((b) => b.bodega.trim()),
        }
      : { existencias: p.existencias, agotado: p.agotado, bodegas: p.bodegas, lotes: p.lotes };
    delete (datos as Partial<Producto> & { id?: string }).id;
    const { error: err } = id ? await supabase.from("productos").update(datos).eq("id", id) : await supabase.from("productos").insert(datos);
    setGuardando(false);
    if (err) return setError(`No se pudo guardar el producto: ${err.message}`);
    alGuardar(id ? "Cambios guardados" : "Producto creado");
  }

  const seccion = "mt-5 border-t border-p-borde pt-5";

  return (
    <Capa
      titulo={id ? "Actualizar producto" : "Nuevo producto"}
      alCerrar={alCerrar}
      pie={
        <>
          <Boton variante="secundario" className="h-[42px] px-4 text-[15px]" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton variante="acento" className="h-[42px] px-4 text-[15px]" onClick={guardar} disabled={guardando}>
            {guardando && <Loader2 className="size-4 animate-spin" />}
            Guardar
          </Boton>
        </>
      }
    >
      <div className="grid gap-x-5 gap-y-4 p-5 lg:grid-cols-[240px_1fr_1fr]">
        {/* Columna izquierda: imagen, tipo y código de barras */}
        <div className="space-y-4">
          <div className="rounded-[5px] bg-white p-3 shadow-[0_1px_6px_rgba(16,24,40,0.14)]">
            <p className="titulo-p text-center text-[13px] font-semibold tracking-[0.02em] uppercase">Imagen de presentación</p>
            <button
              type="button"
              disabled={soloLectura}
              onClick={() => selector.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setArrastrando(true);
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(e) => {
                e.preventDefault();
                setArrastrando(false);
                elegirFoto(e.dataTransfer.files?.[0]);
              }}
              aria-label="Elegir la imagen del producto"
              className={cn(
                "relative mt-2.5 flex h-[195px] w-full cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[4px] border-[1.5px] border-dashed p-2.5",
                arrastrando ? "border-p-primario bg-p-suave" : "border-[#a8b1bd] bg-white",
              )}
            >
              {vista ? (
                <Image src={vista} alt="Imagen del producto" fill unoptimized sizes="216px" className="object-contain p-2" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`${BASE}/sites/envasesdelatorre/panel/caja.png`} alt="" className="mt-3 h-[96px] w-auto" />
              )}
              {!vista && (
                <span className="flex w-full items-center gap-2 rounded-[5px] border border-p-borde bg-[#f7f9fb] px-3 py-2 text-left">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-p-primario text-white">
                    <Plus className="size-4" strokeWidth={3} />
                  </span>
                  <span className="titulo-p text-[12px] leading-[15px] font-semibold text-p-primario">Arrastre aquí o haga clic para seleccionar</span>
                </span>
              )}
            </button>
            <input ref={selector} type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(e) => elegirFoto(e.target.files?.[0])} />
            <Boton className="mt-2.5 h-[33px] w-full text-[14px]" onClick={() => selector.current?.click()} disabled={soloLectura}>
              <Icono nombre="foto" tam={18} />
              Subir imagen
            </Boton>
            <p className="mt-2 text-center text-[12px] text-p-texto">JPG o PNG. Máximo 1 MB.</p>
          </div>

          <div className="space-y-3 pt-1 text-[14px]">
            {(
              [
                ["producto", "Producto"],
                ["insumo", "Insumo"],
                ["receta", "Receta / Servicio / Combo"],
              ] as const
            ).map(([v, t]) => (
              <label key={v} className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" disabled={soloLectura} checked={p.tipo === v} onChange={() => set("tipo", v)} className="size-[15px] accent-p-primario" />
                {t}
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-2 pt-2">
              <input type="checkbox" disabled={soloLectura} checked={p.en_linea !== false} onChange={(e) => set("en_linea", e.target.checked)} className="size-[15px] accent-p-primario" />
              Vender en línea
            </label>
            {p.en_linea !== false && <p className="text-[12px] leading-[16px] text-p-texto">Sale en la tienda en línea con su foto y su precio. El cliente no ve cuántos quedan.</p>}
          </div>

          <div ref={barras} className="mx-auto flex h-[77px] w-[210px] items-center justify-center rounded-[4px] border-[1.5px] border-dashed border-[#a8b1bd] px-2">
            {p.codigo_barras ? <CodigoBarras codigo={p.codigo_barras} className="h-[66px] w-auto" /> : <span className="text-[13px] text-p-texto">Sin código: oprima «Generar»</span>}
          </div>
          <div className="text-center">
            <Boton variante="secundario" className="h-[33px] px-3" onClick={imprimir} title="Imprimir la etiqueta con el código de barras">
              <Icono nombre="notas" tam={17} />
              Imprimir
            </Boton>
          </div>
        </div>

        {/* Columna del medio */}
        <div className="space-y-3.5">
          <label className={etiqueta}>
            Nombre
            <input autoFocus disabled={soloLectura} value={p.nombre} onChange={(e) => set("nombre", e.target.value)} placeholder="Ej. Frasco gotero ámbar 30 ml" className={cn(campo, "h-[33px]")} />
          </label>
          <label className={etiqueta}>
            Descripción
            <textarea disabled={soloLectura} rows={4} value={p.descripcion} onChange={(e) => set("descripcion", e.target.value)} placeholder="Para qué sirve, presentación, medida…" className={cn(area, "h-[84px] resize-none")} />
          </label>
          <label className={etiqueta}>
            Nota de garantía
            <textarea disabled={soloLectura} rows={4} value={p.nota_garantia ?? ""} onChange={(e) => set("nota_garantia", e.target.value)} placeholder="Condiciones o detalle de la garantía" className={cn(area, "h-[84px] resize-none")} />
          </label>
          <div>
            <span className={etiqueta}>Código de barras</span>
            <div className="mt-1 flex gap-2">
              <input
                disabled={soloLectura}
                value={p.codigo_barras}
                onChange={(e) => set("codigo_barras", e.target.value.trim())}
                placeholder="Escanee o genere el código"
                aria-label="Código de barras"
                className={cn(campo, "mt-0 h-[33px]")}
              />
              <Boton className="h-[33px] shrink-0 px-3" onClick={generar} disabled={soloLectura} title="Inventar un código nuevo que no tenga otro producto">
                <Icono nombre="codigo" tam={18} />
                Generar
              </Boton>
            </div>
          </div>
          <div>
            <span className={etiqueta}>Categoría</span>
            {nuevaCategoria === null ? (
              <div className="mt-1 flex gap-2">
                <select disabled={soloLectura} value={p.categoria_id ?? ""} onChange={(e) => set("categoria_id", e.target.value || null)} aria-label="Categoría" className={cn(campo, "mt-0 h-[30px] py-0")}>
                  <option value="">Sin categoría</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                <Boton className="h-[30px] w-10 shrink-0 px-0 text-[16px]" onClick={() => setNuevaCategoria("")} disabled={soloLectura} title="Crear una categoría nueva" aria-label="Crear una categoría nueva">
                  +
                </Boton>
              </div>
            ) : (
              <div className="mt-1 flex gap-2">
                <input autoFocus value={nuevaCategoria} onChange={(e) => setNuevaCategoria(e.target.value)} placeholder="Ej. Aceites" aria-label="Nueva categoría" className={cn(campo, "mt-0 h-[30px]")} />
                <Boton className="h-[30px] px-3" onClick={crearCategoria}>
                  Crear
                </Boton>
                <Boton variante="suave" className="h-[30px] px-2" onClick={() => setNuevaCategoria(null)} aria-label="Cancelar">
                  <X className="size-4" />
                </Boton>
              </div>
            )}
          </div>
          <label className={etiqueta}>
            Inventario
            <select
              disabled={soloLectura}
              value={p.maneja_inventario ? "si" : "no"}
              onChange={(e) => set("maneja_inventario", e.target.value === "si")}
              className={cn(campo, "h-[33px] font-[family-name:var(--font-inter)] font-normal")}
            >
              <option value="si">MANEJA INVENTARIO</option>
              <option value="no">NO MANEJA INVENTARIO</option>
            </select>
          </label>
          <label className={etiqueta}>
            Dirección de imagen
            <textarea
              disabled={soloLectura}
              rows={4}
              value={p.imagen_url ?? ""}
              onChange={(e) => {
                set("imagen_url", e.target.value.trim());
                if (!archivo && !p.imagen && /^https?:\/\/\S+$/.test(e.target.value.trim())) setVista(e.target.value.trim());
              }}
              placeholder="COPIAR DIRECCIÓN DE LA IMAGEN"
              className={cn(area, "h-[84px] resize-none font-[family-name:var(--font-inter)] font-normal")}
            />
          </label>
          <p className="-mt-2 text-[12px] leading-[16px] text-p-texto">También puede pegar una dirección de internet (https://…) si no desea subir una imagen.</p>
        </div>

        {/* Columna derecha */}
        <div className="space-y-3.5">
          <label className={etiqueta}>
            Unidad de medida
            <select disabled={soloLectura} value={p.unidad ?? "Unidad"} onChange={(e) => set("unidad", e.target.value)} className={cn(campo, "h-[33px] font-[family-name:var(--font-inter)] font-normal")}>
              {UNIDADES.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label className={etiqueta}>
            Impuesto
            <select disabled={soloLectura} value={p.impuesto ?? 0} onChange={(e) => set("impuesto", Number(e.target.value))} className={cn(campo, "h-[30px] py-0 font-[family-name:var(--font-inter)] font-normal")}>
              <option value={0}>Sin impuesto</option>
              <option value={5}>IVA 5 %</option>
              <option value={19}>IVA 19 %</option>
            </select>
          </label>
          <label className={etiqueta}>
            Fecha de vencimiento
            <input type="date" disabled={soloLectura} value={p.vence ?? ""} onChange={(e) => set("vence", e.target.value || null)} className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal")} />
          </label>
          <label className={etiqueta}>
            Costo por unidad de compra
            <input inputMode="numeric" disabled={soloLectura} value={p.costo ?? ""} onChange={(e) => set("costo", numero(e.target.value))} placeholder="0" className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal")} />
          </label>
          {esAdmin && <Interruptor activo={conMargen} alCambiar={setConMargen} texto="¿Precio por margen de utilidad?" />}
          {conMargen && (
            <label className={etiqueta}>
              Margen de utilidad (%)
              <input inputMode="decimal" value={p.margen ?? ""} onChange={(e) => set("margen", e.target.value === "" ? null : Number(e.target.value.replace(",", ".")))} placeholder="Ej. 25" className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal")} />
            </label>
          )}
          <label className={etiqueta}>
            Valor por unidad de venta
            <input
              inputMode="numeric"
              disabled={soloLectura || conMargen}
              value={precioCalculado ?? p.precio ?? ""}
              onChange={(e) => set("precio", numero(e.target.value))}
              placeholder="0"
              className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal", conMargen && "text-right")}
            />
            {conMargen && <span className="mt-1 block font-[family-name:var(--font-inter)] text-[12px] font-normal text-p-texto">Se calcula con el costo y el margen{precioCalculado != null && p.costo != null ? ` · Ganancia: ${formatoPesos(precioCalculado - p.costo)}` : ""}</span>}
          </label>
          <label className={cn(etiqueta, "pt-2")}>
            Valor por unidad de venta al por mayor
            <input inputMode="numeric" disabled={soloLectura} value={p.precio_mayor ?? ""} onChange={(e) => set("precio_mayor", numero(e.target.value))} placeholder="0" className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal")} />
          </label>
          <label className={etiqueta}>
            Estado
            <select disabled={soloLectura} value={p.activo ? "si" : "no"} onChange={(e) => set("activo", e.target.value === "si")} className={cn(campo, "h-[33px] font-[family-name:var(--font-inter)] font-normal")}>
              <option value="si">ACTIVO</option>
              <option value="no">INACTIVO</option>
            </select>
            {!p.activo && <span className="mt-1 block font-[family-name:var(--font-inter)] text-[12px] font-normal text-p-error">Este producto está inactivo: no sale en Vender.</span>}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={etiqueta}>
              Venta mínima
              <input type="number" min={1} disabled={soloLectura} value={p.cantidad_minima} onChange={(e) => set("cantidad_minima", Math.max(1, Number(e.target.value) || 1))} className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal")} />
            </label>
            <label className={etiqueta}>
              Se vende de a
              <input type="number" min={1} disabled={soloLectura} value={p.multiplo} onChange={(e) => set("multiplo", Math.max(1, Number(e.target.value) || 1))} className={cn(campo, "h-[30px] font-[family-name:var(--font-inter)] font-normal")} />
            </label>
          </div>
        </div>

        {/* Parte de abajo: bodegas, características, IMEI y lotes */}
        <div className="lg:col-span-2 lg:col-start-2">
          {p.maneja_inventario ? (
            <>
              <p className="text-[14px] leading-[20px] text-p-oscuro">
                Gestione la cantidad del producto que tiene en cada bodega y en el stock mínimo especifique cuál es la cantidad mínima que debe haber en bodega para
                que el sistema marque la alerta. Lo que se vende sale del punto de venta.
              </p>
              <div className="mt-3 grid grid-cols-[1fr_150px_150px_24px] items-end gap-x-3 gap-y-2">
                <span className={etiqueta}>Bodega</span>
                <span className={etiqueta}>Stock</span>
                <span className={etiqueta}>Stock mínimo</span>
                <span />
                <input value="PUNTO DE VENTA" disabled aria-label="Bodega" className={cn(campo, "mt-0 h-[30px] bg-[#e9ecf0]")} />
                <input inputMode="numeric" value={p.existencias ?? 0} onChange={(e) => set("existencias", numero(e.target.value) ?? 0)} aria-label="Stock en el punto de venta" className={cn(campo, "mt-0 h-[30px] bg-p-aviso")} />
                <input inputMode="numeric" disabled={soloLectura} value={p.stock_minimo ?? 0} onChange={(e) => set("stock_minimo", numero(e.target.value) ?? 0)} aria-label="Stock mínimo en el punto de venta" className={cn(campo, "mt-0 h-[30px] bg-p-aviso")} />
                <span />
                {(p.bodegas ?? []).map((b, i) => (
                  <FilaBodega
                    key={i}
                    b={b}
                    alCambiar={(nb) => set("bodegas", (p.bodegas ?? []).map((x, j) => (j === i ? nb : x)))}
                    alQuitar={() => set("bodegas", (p.bodegas ?? []).filter((_, j) => j !== i))}
                  />
                ))}
              </div>
              <Boton variante="secundario" className="mt-3 h-[30px] px-3 text-[13px]" onClick={() => set("bodegas", [...(p.bodegas ?? []), { bodega: "", stock: 0, minimo: 0 }])}>
                <Icono nombre="bodega" tam={16} />
                Nueva bodega
              </Boton>
            </>
          ) : (
            <p className="rounded-[5px] bg-p-suave px-4 py-3 text-[14px] text-p-oscuro">Este producto no maneja inventario: se vende sin contar existencias (por ejemplo, un servicio o un producto por encargo).</p>
          )}

          <div className={seccion}>
            <Interruptor activo={caracterizar} alCambiar={(v) => { setCaracterizar(v); if (v && !(p.caracteristicas ?? []).length) set("caracteristicas", [{ caracteristica: "", valor: "" }]); }} texto="¿Caracterizar producto?" />
            {caracterizar && (
              <div className="mt-3">
                <div className="grid grid-cols-[1fr_1fr_24px] gap-x-3 gap-y-2">
                  <span className={etiqueta}>Característica</span>
                  <span className={etiqueta}>Valor</span>
                  <span />
                  {(p.caracteristicas ?? []).map((c, i) => (
                    <FilaDoble
                      key={i}
                      a={c.caracteristica}
                      b={c.valor}
                      pa="Ej. Color"
                      pb="Ej. Rojo"
                      alCambiar={(a, b) => set("caracteristicas", (p.caracteristicas ?? []).map((x, j) => (j === i ? { caracteristica: a, valor: b } : x)))}
                      alQuitar={() => set("caracteristicas", (p.caracteristicas ?? []).filter((_, j) => j !== i))}
                    />
                  ))}
                </div>
                <Boton variante="secundario" className="mt-3 h-[30px] px-3 text-[13px]" onClick={() => set("caracteristicas", [...(p.caracteristicas ?? []), { caracteristica: "", valor: "" }])}>
                  + Agregar característica
                </Boton>
              </div>
            )}
          </div>

          <div className={seccion}>
            <Interruptor activo={conImei} alCambiar={setConImei} texto="¿Agregar IMEI?" />
            {conImei && (
              <>
                <textarea rows={4} value={imeiTexto} onChange={(e) => setImeiTexto(e.target.value)} placeholder="Un IMEI por renglón (15 números)" aria-label="IMEI" className={cn(area, "mt-3 h-[84px] resize-none")} />
                <p className="mt-1 text-[12px] text-p-texto">Un IMEI tiene 15 números (marque *#06# en el celular para verlo).</p>
              </>
            )}
          </div>

          <div className={seccion}>
            <Interruptor activo={conLotes} alCambiar={(v) => { setConLotes(v); if (v && !(p.lotes ?? []).length) set("lotes", [{ numero: "", vence: "", cantidad: 0 }]); }} texto="¿Maneja lotes?" />
            {conLotes && (
              <div className="mt-3">
                <div className="grid grid-cols-[1fr_150px_150px_24px] gap-x-3 gap-y-2">
                  <span className={etiqueta}>Número de lote</span>
                  <span className={etiqueta}>Vence</span>
                  <span className={etiqueta}>Cantidad</span>
                  <span />
                  {(p.lotes ?? []).map((l, i) => (
                    <FilaLote
                      key={i}
                      l={l}
                      alCambiar={(nl) => set("lotes", (p.lotes ?? []).map((x, j) => (j === i ? nl : x)))}
                      alQuitar={() => set("lotes", (p.lotes ?? []).filter((_, j) => j !== i))}
                    />
                  ))}
                </div>
                <Boton variante="secundario" className="mt-3 h-[30px] px-3 text-[13px]" onClick={() => set("lotes", [...(p.lotes ?? []), { numero: "", vence: "", cantidad: 0 }])}>
                  <Icono nombre="lote" tam={16} />
                  Agregar lote
                </Boton>
                <p className="mt-2 text-[12px] text-p-texto">
                  Los lotes suman {sumaLotes} · en el punto de venta hay {p.existencias ?? 0}
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-5">
              <Aviso>{error}</Aviso>
            </div>
          )}
        </div>
      </div>
    </Capa>
  );
}

function Quitar({ alQuitar, texto }: { alQuitar: () => void; texto: string }) {
  return (
    <button type="button" onClick={alQuitar} aria-label={texto} title={texto} className="flex h-[30px] cursor-pointer items-center justify-center text-p-error">
      <X className="size-4" strokeWidth={3} />
    </button>
  );
}

function FilaBodega({ b, alCambiar, alQuitar }: { b: { bodega: string; stock: number; minimo: number }; alCambiar: (b: { bodega: string; stock: number; minimo: number }) => void; alQuitar: () => void }) {
  return (
    <>
      <input value={b.bodega} onChange={(e) => alCambiar({ ...b, bodega: e.target.value.toUpperCase() })} placeholder="Ej. Bodega 2" aria-label="Nombre de la bodega" className={cn(campo, "mt-0 h-[30px]")} />
      <input inputMode="numeric" value={b.stock} onChange={(e) => alCambiar({ ...b, stock: Number(e.target.value.replace(/\D/g, "")) || 0 })} aria-label="Stock en la bodega" className={cn(campo, "mt-0 h-[30px] bg-p-aviso")} />
      <input inputMode="numeric" value={b.minimo} onChange={(e) => alCambiar({ ...b, minimo: Number(e.target.value.replace(/\D/g, "")) || 0 })} aria-label="Stock mínimo en la bodega" className={cn(campo, "mt-0 h-[30px] bg-p-aviso")} />
      <Quitar alQuitar={alQuitar} texto="Quitar esta bodega" />
    </>
  );
}

function FilaDoble({ a, b, pa, pb, alCambiar, alQuitar }: { a: string; b: string; pa: string; pb: string; alCambiar: (a: string, b: string) => void; alQuitar: () => void }) {
  return (
    <>
      <input value={a} onChange={(e) => alCambiar(e.target.value, b)} placeholder={pa} aria-label="Característica" className={cn(campo, "mt-0 h-[30px]")} />
      <input value={b} onChange={(e) => alCambiar(a, e.target.value)} placeholder={pb} aria-label="Valor" className={cn(campo, "mt-0 h-[30px]")} />
      <Quitar alQuitar={alQuitar} texto="Quitar esta característica" />
    </>
  );
}

function FilaLote({ l, alCambiar, alQuitar }: { l: { numero: string; vence: string; cantidad: number }; alCambiar: (l: { numero: string; vence: string; cantidad: number }) => void; alQuitar: () => void }) {
  return (
    <>
      <input value={l.numero} onChange={(e) => alCambiar({ ...l, numero: e.target.value })} placeholder="Ej. L-2026-01" aria-label="Número de lote" className={cn(campo, "mt-0 h-[30px]")} />
      <input type="date" value={l.vence} onChange={(e) => alCambiar({ ...l, vence: e.target.value })} aria-label="Vencimiento del lote" className={cn(campo, "mt-0 h-[30px]")} />
      <input inputMode="numeric" value={l.cantidad} onChange={(e) => alCambiar({ ...l, cantidad: Number(e.target.value.replace(/\D/g, "")) || 0 })} aria-label="Cantidad del lote" className={cn(campo, "mt-0 h-[30px]")} />
      <Quitar alQuitar={alQuitar} texto="Quitar este lote" />
    </>
  );
}

