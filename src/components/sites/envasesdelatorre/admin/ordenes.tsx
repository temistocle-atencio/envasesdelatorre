"use client";

import { Eye, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { enlaceWhatsAppCliente, formatoPesos, METODOS_PAGO, type Producto } from "@/lib/tienda";
import { brand } from "../data";
import { WhatsAppIcon } from "../whatsapp-icon";
import { useProveedores, type Proveedor } from "./proveedores";
import { Encabezado, fechaCorta, Filtro, hoyBogota, Paginacion, Tabla } from "./tabla";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type Orden = {
  numero: number;
  proveedor_id: string | null;
  fecha: string;
  fecha_estimada: string | null;
  estado: "pendiente" | "recibida" | "cancelada";
  notas: string;
  compra_numero: number | null;
  proveedores: { nombre: string; celular_vendedor: string; telefono: string } | null;
  orden_items: { id: number; producto_id: string | null; nombre: string; cantidad: number; costo_unitario: number }[];
};
type Linea = { producto_id: string; nombre: string; cantidad: number; costo_unitario: number };

const POR_PAGINA = 10;
const totalOrden = (o: Orden) => o.orden_items.reduce((s, i) => s + i.cantidad * i.costo_unitario, 0);
const atrasada = (o: Orden) => o.estado === "pendiente" && !!o.fecha_estimada && o.fecha_estimada < hoyBogota();

function mensajeOrden(o: Orden) {
  return [
    `Hola, le escribimos de ${brand.name}. Le enviamos la orden de compra No. ${o.numero}:`,
    "",
    ...o.orden_items.map((i) => `• ${i.cantidad} x ${i.nombre}`),
    "",
    o.fecha_estimada ? `La necesitamos para el ${fechaCorta(o.fecha_estimada)}.` : "",
    o.notas ? `Nota: ${o.notas}` : "",
    "Muchas gracias.",
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");
}

export function OrdenesPanel() {
  const [ordenes, setOrdenes] = useState<Orden[]>([]);
  const [filtro, setFiltro] = useState<"pendiente" | "recibida" | "cancelada" | "todas">("pendiente");
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState<Orden | "nueva" | null>(null);
  const [viendo, setViendo] = useState<Orden | null>(null);
  const proveedores = useProveedores();

  useEffect(() => {
    let q = supabase
      .from("ordenes_compra")
      .select("*, proveedores(nombre, celular_vendedor, telefono), orden_items(id, producto_id, nombre, cantidad, costo_unitario)")
      .order("numero", { ascending: false });
    if (filtro !== "todas") q = q.eq("estado", filtro);
    q.then(({ data }) => setOrdenes((data as unknown as Orden[]) ?? []));
  }, [filtro, version]);

  const lista = ordenes.filter((o) => !buscar.trim() || `${o.numero} ${o.proveedores?.nombre ?? ""}`.toLowerCase().includes(buscar.trim().toLowerCase()));
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const recargar = () => setVersion((v) => v + 1);

  return (
    <div>
      <Encabezado titulo="Órdenes de compra" subtitulo="Lo que le pides a tus proveedores antes de que llegue la mercancía">
        <Boton onClick={() => setEditando("nueva")}>
          <Plus className="size-4" />
          Nueva orden
        </Boton>
      </Encabezado>
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Estado" className="w-full sm:w-[200px]">
            <select value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)} className={campo}>
              <option value="pendiente">Pendientes</option>
              <option value="recibida">Recibidas</option>
              <option value="cancelada">Canceladas</option>
              <option value="todas">Todas</option>
            </select>
          </Filtro>
          <label className="ml-auto flex w-full items-center gap-2 rounded-[12px] border-2 border-black/10 px-3 sm:w-[280px]">
            <Search className="size-4 text-body" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Número o proveedor" aria-label="Buscar orden" className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none" />
          </label>
        </div>
        <div className="mt-4">
          <Tabla
            vacio="No hay órdenes registradas"
            columnas={[{ titulo: "Item" }, { titulo: "No." }, { titulo: "Fecha orden" }, { titulo: "Proveedor" }, { titulo: "Fecha estimada" }, { titulo: "Productos" }, { titulo: "Total" }, { titulo: "Estado" }, { titulo: "Acciones" }]}
          >
            {lista.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA).map((o, i) => (
              <tr key={o.numero}>
                <td className="text-center">{(paginaActual - 1) * POR_PAGINA + i + 1}</td>
                <td className="text-center font-semibold">{o.numero}</td>
                <td className="text-center">{fechaCorta(o.fecha)}</td>
                <td>{o.proveedores?.nombre ?? "Sin proveedor"}</td>
                <td className={cn("text-center", atrasada(o) && "font-semibold text-plum")}>{o.fecha_estimada ? fechaCorta(o.fecha_estimada) : "—"}</td>
                <td className="text-center">{o.orden_items.length}</td>
                <td className="text-right font-semibold">{formatoPesos(totalOrden(o))}</td>
                <td className="text-center">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                      atrasada(o) ? "bg-plum text-white" : o.estado === "pendiente" ? "bg-plum-soft text-plum" : o.estado === "recibida" ? "bg-mint text-teal" : "bg-black/5 text-body",
                    )}
                  >
                    {atrasada(o) ? "Atrasada" : o.estado === "pendiente" ? "Pendiente" : o.estado === "recibida" ? `Recibida · compra ${o.compra_numero}` : "Cancelada"}
                  </span>
                </td>
                <td>
                  <span className="flex justify-center gap-1">
                    <button type="button" onClick={() => setViendo(o)} aria-label={`Ver orden ${o.numero}`} className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-teal hover:bg-mint">
                      <Eye className="size-[18px]" />
                    </button>
                    {(o.proveedores?.celular_vendedor || o.proveedores?.telefono) && (
                      <a
                        href={enlaceWhatsAppCliente(o.proveedores.celular_vendedor || o.proveedores.telefono, mensajeOrden(o))}
                        target="_blank"
                        rel="noopener"
                        aria-label={`Enviar la orden ${o.numero} por WhatsApp`}
                        title="Enviar por WhatsApp"
                        className="flex size-8 items-center justify-center rounded-full bg-[#25d366] text-white"
                      >
                        <WhatsAppIcon className="size-4" />
                      </a>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion pagina={paginaActual} total={lista.length} porPagina={POR_PAGINA} etiqueta="órdenes" alCambiar={setPagina} />
        </div>
      </Tarjeta>

      {editando && (
        <EditorOrden
          orden={editando === "nueva" ? null : editando}
          proveedores={proveedores.filter((p) => p.activo)}
          alCerrar={() => setEditando(null)}
          alGuardar={() => {
            setEditando(null);
            recargar();
          }}
        />
      )}
      {viendo && (
        <DetalleOrden
          orden={viendo}
          alEditar={() => {
            setEditando(viendo);
            setViendo(null);
          }}
          alCerrar={() => setViendo(null)}
          alCambiar={() => {
            setViendo(null);
            recargar();
          }}
        />
      )}
    </div>
  );
}

function EditorOrden({ orden, proveedores, alCerrar, alGuardar }: { orden: Orden | null; proveedores: Proveedor[]; alCerrar: () => void; alGuardar: () => void }) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [proveedor, setProveedor] = useState(orden?.proveedor_id ?? "");
  const [estimada, setEstimada] = useState(orden?.fecha_estimada ?? "");
  const [notas, setNotas] = useState(orden?.notas ?? "");
  const [lineas, setLineas] = useState<Linea[]>(
    orden?.orden_items.filter((i) => i.producto_id).map((i) => ({ producto_id: i.producto_id as string, nombre: i.nombre, cantidad: i.cantidad, costo_unitario: i.costo_unitario })) ?? [],
  );
  const [buscar, setBuscar] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("productos")
      .select("*")
      .eq("activo", true)
      .order("nombre")
      .then(({ data }) => setProductos((data as Producto[]) ?? []));
  }, []);

  const sugerencias = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return q ? productos.filter((p) => `${p.nombre} ${p.codigo_barras}`.toLowerCase().includes(q)).slice(0, 6) : [];
  }, [buscar, productos]);

  const agregar = (p: Producto) => {
    setLineas((l) => (l.some((x) => x.producto_id === p.id) ? l : [...l, { producto_id: p.id, nombre: p.nombre, cantidad: 1, costo_unitario: p.costo ?? 0 }]));
    setBuscar("");
  };
  const bajo = productos.filter((p) => p.existencias !== null && p.existencias <= Math.max(p.cantidad_minima, 5));

  async function guardar() {
    setError(null);
    if (lineas.length === 0) return setError("Agrega al menos un producto a la orden.");
    const datos = { proveedor_id: proveedor || null, fecha_estimada: estimada || null, notas };
    let numero = orden?.numero;
    if (numero) {
      const r = await supabase.from("ordenes_compra").update(datos).eq("numero", numero);
      if (r.error) return setError(r.error.message);
      await supabase.from("orden_items").delete().eq("orden_numero", numero);
    } else {
      const r = await supabase.from("ordenes_compra").insert(datos).select("numero").single();
      if (r.error) return setError(r.error.message);
      numero = r.data.numero as number;
    }
    const r = await supabase.from("orden_items").insert(lineas.map((l) => ({ ...l, orden_numero: numero })));
    if (r.error) return setError(r.error.message);
    alGuardar();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={alCerrar}>
      <div role="dialog" aria-modal="true" aria-label="Orden de compra" onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-[640px] overflow-y-auto bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[22px] font-bold">{orden ? `Editar orden No. ${orden.numero}` : "Nueva orden de compra"}</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-[13px] font-semibold">
            Proveedor
            <select value={proveedor} onChange={(e) => setProveedor(e.target.value)} className={campo}>
              <option value="">Sin proveedor</option>
              {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-semibold">Fecha estimada de llegada<input type="date" value={estimada} onChange={(e) => setEstimada(e.target.value)} className={campo} /></label>
          <label className="text-[13px] font-semibold sm:col-span-2">Nota para el proveedor<input value={notas} onChange={(e) => setNotas(e.target.value)} className={campo} /></label>
        </div>
        <div className="relative mt-4">
          <label className="flex items-center gap-2 rounded-[12px] border-2 border-black/10 px-3 focus-within:border-teal">
            <Search className="size-4 text-body" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Busca y agrega productos a tu orden" aria-label="Buscar producto para la orden" className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none" />
          </label>
          {sugerencias.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-[12px] border border-black/10 bg-white shadow-lg">
              {sugerencias.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => agregar(p)} className="flex w-full cursor-pointer justify-between px-4 py-2 text-left text-[14px] hover:bg-mint">
                    <span>{p.nombre}</span>
                    <span className="text-body">Stock {p.existencias ?? "—"}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {bajo.length > 0 && (
          <button type="button" onClick={() => bajo.forEach(agregar)} className="mt-2 cursor-pointer text-[13px] font-semibold text-teal hover:underline">
            + Agregar lo que se está acabando ({bajo.length})
          </button>
        )}
        <ul className="mt-3 divide-y divide-black/5">
          {lineas.map((l) => (
            <li key={l.producto_id} className="flex items-center gap-2 py-2 text-[14px]">
              <span className="min-w-0 flex-1">{l.nombre}</span>
              <input type="number" min={1} aria-label={`Cantidad de ${l.nombre}`} value={l.cantidad} onChange={(e) => setLineas((x) => x.map((y) => (y.producto_id === l.producto_id ? { ...y, cantidad: Math.max(1, Number(e.target.value) || 1) } : y)))} className={cn(campo, "mt-0 w-[80px] px-2 text-right")} />
              <input type="number" min={0} aria-label={`Costo de ${l.nombre}`} value={l.costo_unitario} onChange={(e) => setLineas((x) => x.map((y) => (y.producto_id === l.producto_id ? { ...y, costo_unitario: Math.max(0, Number(e.target.value) || 0) } : y)))} className={cn(campo, "mt-0 w-[100px] px-2 text-right")} />
              <button type="button" aria-label={`Quitar ${l.nombre}`} onClick={() => setLineas((x) => x.filter((y) => y.producto_id !== l.producto_id))} className="cursor-pointer text-plum"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t border-black/10 pt-3 font-bold">
          <span>Total estimado</span>
          <span>{formatoPesos(lineas.reduce((s, l) => s + l.cantidad * l.costo_unitario, 0))}</span>
        </p>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <div className="mt-5 flex gap-2">
          <Boton onClick={guardar}>Guardar orden</Boton>
          <Boton variante="suave" onClick={alCerrar}>Cancelar</Boton>
        </div>
      </div>
    </div>
  );
}

function DetalleOrden({ orden, alEditar, alCerrar, alCambiar }: { orden: Orden; alEditar: () => void; alCerrar: () => void; alCambiar: () => void }) {
  const [recibidas, setRecibidas] = useState(() => Object.fromEntries(orden.orden_items.map((i) => [i.id, i.cantidad])));
  const [costos, setCostos] = useState(() => Object.fromEntries(orden.orden_items.map((i) => [i.id, i.costo_unitario])));
  const [forma, setForma] = useState<"contado" | "credito">("contado");
  const [metodo, setMetodo] = useState("Efectivo");
  const [factura, setFactura] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const pendiente = orden.estado === "pendiente";

  async function recibir() {
    setError(null);
    const items = orden.orden_items
      .filter((i) => i.producto_id && (recibidas[i.id] ?? 0) > 0)
      .map((i) => ({ producto_id: i.producto_id, cantidad: recibidas[i.id], costo_unitario: costos[i.id] ?? 0 }));
    if (items.length === 0) return setError("No llegó ningún producto: escribe las cantidades recibidas.");
    const { data, error: err } = await supabase.rpc("recibir_orden", { p_numero: orden.numero, datos: { forma, metodo, factura }, items });
    if (err) return setError(err.message);
    setOk(`El stock subió y la orden No. ${orden.numero} quedó como compra No. ${data}.`);
    window.setTimeout(alCambiar, 1500);
  }

  async function cancelar() {
    if (!window.confirm(`¿Cancelar la orden No. ${orden.numero}?`)) return;
    const { error: err } = await supabase.from("ordenes_compra").update({ estado: "cancelada" }).eq("numero", orden.numero);
    if (err) setError(err.message);
    else alCambiar();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={alCerrar}>
      <div role="dialog" aria-modal="true" aria-label={`Orden ${orden.numero}`} onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-[600px] overflow-y-auto bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[22px] font-bold">Orden de compra No. {orden.numero}</h2>
            <p className="text-[13px] text-body">{orden.proveedores?.nombre ?? "Sin proveedor"} · {fechaCorta(orden.fecha)}</p>
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        {pendiente && <p className="mt-4 text-[14px] text-body">Cuando llegue la mercancía, revisa lo que llegó y oprime «Recibir»: se vuelve una compra y sube el stock.</p>}
        <ul className="mt-3 divide-y divide-black/5">
          <li className="grid grid-cols-[1fr_80px_80px_100px] gap-2 py-2 text-[12px] font-bold text-body">
            <span>Producto</span><span className="text-right">Pedido</span><span className="text-right">Llegó</span><span className="text-right">Costo</span>
          </li>
          {orden.orden_items.map((i) => (
            <li key={i.id} className="grid grid-cols-[1fr_80px_80px_100px] items-center gap-2 py-2 text-[14px]">
              <span>{i.nombre}</span>
              <span className="text-right">{i.cantidad}</span>
              {pendiente ? (
                <>
                  <input type="number" min={0} aria-label={`Cantidad recibida de ${i.nombre}`} value={recibidas[i.id] ?? 0} onChange={(e) => setRecibidas({ ...recibidas, [i.id]: Math.max(0, Number(e.target.value) || 0) })} className={cn(campo, "mt-0 px-2 text-right")} />
                  <input type="number" min={0} aria-label={`Costo de ${i.nombre}`} value={costos[i.id] ?? 0} onChange={(e) => setCostos({ ...costos, [i.id]: Math.max(0, Number(e.target.value) || 0) })} className={cn(campo, "mt-0 px-2 text-right")} />
                </>
              ) : (
                <>
                  <span />
                  <span className="text-right">{formatoPesos(i.costo_unitario)}</span>
                </>
              )}
            </li>
          ))}
        </ul>
        {pendiente && (
          <div className="mt-4 space-y-3 rounded-[16px] bg-mint p-4">
            <div className="grid grid-cols-2 gap-2">
              {(["contado", "credito"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setForma(f)} className={cn("cursor-pointer rounded-[12px] border-2 bg-white py-2 text-[13px] font-bold", forma === f ? "border-teal text-teal" : "border-black/10")}>
                  {f === "contado" ? "CONTADO" : "CRÉDITO"}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {forma === "contado" && (
                <label className="text-[13px] font-semibold">
                  Se pagó con
                  <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>{METODOS_PAGO.map((m) => <option key={m}>{m}</option>)}</select>
                </label>
              )}
              <label className="text-[13px] font-semibold">Factura del proveedor<input value={factura} onChange={(e) => setFactura(e.target.value)} className={campo} /></label>
            </div>
          </div>
        )}
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        {ok && <div className="mt-3"><Aviso tipo="ok">{ok}</Aviso></div>}
        <div className="mt-5 flex flex-wrap gap-2">
          {pendiente && (
            <>
              <Boton onClick={recibir}>Recibir mercancía</Boton>
              <Boton variante="secundario" onClick={alEditar}>Editar</Boton>
              <Boton variante="peligro" onClick={cancelar}>Cancelar orden</Boton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
