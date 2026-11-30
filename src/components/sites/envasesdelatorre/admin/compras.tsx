"use client";

import { Eye, Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { formatoPesos, METODOS_PAGO, type Producto } from "@/lib/tienda";
import { EditorProveedor, useProveedores } from "./proveedores";
import { descargarCSV, Encabezado, fechaCorta, fechaHora, Filtro, hoyBogota, Paginacion, Tabla } from "./tabla";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type Linea = { producto_id: string; nombre: string; codigo: string; cantidad: number; costo_unitario: number };

export function NuevaCompraPanel({ alGuardar }: { alGuardar: () => void }) {
  const [versionProv, setVersionProv] = useState(0);
  const proveedores = useProveedores(versionProv);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [buscar, setBuscar] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [factura, setFactura] = useState("");
  const [fecha, setFecha] = useState(hoyBogota());
  const [forma, setForma] = useState<"contado" | "credito">("contado");
  const [metodo, setMetodo] = useState("Efectivo");
  const [vence, setVence] = useState("");
  const [nuevoProveedor, setNuevoProveedor] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  useEffect(() => {
    supabase
      .from("productos")
      .select("*")
      .order("nombre")
      .then(({ data }) => setProductos((data as Producto[]) ?? []));
  }, []);

  const sugerencias = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    if (!q) return [];
    const exacto = productos.find((p) => p.codigo_barras && p.codigo_barras === buscar.trim());
    if (exacto) return [exacto];
    return productos.filter((p) => `${p.nombre} ${p.codigo_barras} ${p.referencia}`.toLowerCase().includes(q)).slice(0, 8);
  }, [buscar, productos]);

  const agregar = (p: Producto) => {
    setLineas((l) =>
      l.some((x) => x.producto_id === p.id)
        ? l.map((x) => (x.producto_id === p.id ? { ...x, cantidad: x.cantidad + 1 } : x))
        : [...l, { producto_id: p.id, nombre: p.nombre, codigo: p.codigo_barras, cantidad: 1, costo_unitario: p.costo ?? 0 }],
    );
    setBuscar("");
  };
  const cambiar = (id: string, k: "cantidad" | "costo_unitario", v: number) =>
    setLineas((l) => l.map((x) => (x.producto_id === id ? { ...x, [k]: Math.max(k === "cantidad" ? 1 : 0, v || 0) } : x)));

  const total = lineas.reduce((s, l) => s + l.cantidad * l.costo_unitario, 0);
  const bajoMinimo = productos.filter((p) => p.activo && p.existencias !== null && p.existencias <= Math.max(p.cantidad_minima, 5));

  async function guardar() {
    setMensaje(null);
    if (lineas.length === 0) return setMensaje({ tipo: "error", texto: "Agrega al menos un producto a la compra." });
    setGuardando(true);
    const { data, error } = await supabase.rpc("registrar_compra", {
      datos: { proveedor_id: proveedor, factura, fecha, forma, metodo, vence: forma === "credito" ? vence : "" },
      items: lineas.map(({ producto_id, cantidad, costo_unitario }) => ({ producto_id, cantidad, costo_unitario })),
    });
    setGuardando(false);
    if (error) return setMensaje({ tipo: "error", texto: error.message });
    setMensaje({ tipo: "ok", texto: `Compra No. ${data} guardada. El stock ya subió${forma === "credito" ? " y quedó en cuentas por pagar" : ""}.` });
    setLineas([]);
    setFactura("");
    alGuardar();
  }

  return (
    <div>
      <Encabezado titulo="Nueva compra" subtitulo="Registra la mercancía que llega: sube el stock y actualiza el valor de compra" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Tarjeta className="min-w-0 p-4 sm:p-5">
          <div className="relative">
            <label className="flex items-center gap-2 rounded-[12px] border-2 border-black/10 bg-white px-3 focus-within:border-teal">
              <Search className="size-4 text-body" />
              <input
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && sugerencias[0]) {
                    e.preventDefault();
                    agregar(sugerencias[0]);
                  }
                }}
                placeholder="Buscar producto por nombre o código (sirve con lector de código de barras)"
                aria-label="Buscar producto para la compra"
                className="min-w-0 flex-1 bg-transparent py-3 text-[14px] outline-none"
              />
            </label>
            {sugerencias.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-[12px] border border-black/10 bg-white shadow-lg">
                {sugerencias.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => agregar(p)} className="flex w-full cursor-pointer justify-between gap-3 px-4 py-2.5 text-left text-[14px] hover:bg-mint">
                      <span>{p.nombre}</span>
                      <span className="text-body">Stock {p.existencias ?? "—"} · {p.costo != null ? formatoPesos(p.costo) : "sin costo"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {bajoMinimo.length > 0 && (
            <button
              type="button"
              onClick={() => bajoMinimo.forEach(agregar)}
              className="mt-3 cursor-pointer text-[13px] font-semibold text-teal hover:underline"
            >
              + Agregar lo que se está acabando ({bajoMinimo.length})
            </button>
          )}
          <div className="mt-4">
            <Tabla
              anchoMinimo="min-w-[560px]"
              vacio="Busca y agrega productos a tu compra"
              columnas={[{ titulo: "Item" }, { titulo: "Código" }, { titulo: "Producto", className: "min-w-[150px]" }, { titulo: "Cant." }, { titulo: "Costo unitario" }, { titulo: "Total" }, { titulo: "" }]}
            >
              {lineas.map((l, i) => (
                <tr key={l.producto_id}>
                  <td className="text-center">{i + 1}</td>
                  <td className="text-center font-mono text-[12px]">{l.codigo || "—"}</td>
                  <td>{l.nombre}</td>
                  <td className="w-[110px]">
                    <input type="number" min={1} aria-label={`Cantidad de ${l.nombre}`} value={l.cantidad} onChange={(e) => cambiar(l.producto_id, "cantidad", Number(e.target.value))} className={cn(campo, "mt-0 px-2 text-right")} />
                  </td>
                  <td className="w-[140px]">
                    <input type="number" min={0} aria-label={`Costo de ${l.nombre}`} value={l.costo_unitario} onChange={(e) => cambiar(l.producto_id, "costo_unitario", Number(e.target.value))} className={cn(campo, "mt-0 px-2 text-right")} />
                  </td>
                  <td className="text-right font-semibold">{formatoPesos(l.cantidad * l.costo_unitario)}</td>
                  <td className="text-center">
                    <button type="button" aria-label={`Quitar ${l.nombre}`} onClick={() => setLineas((x) => x.filter((y) => y.producto_id !== l.producto_id))} className="cursor-pointer text-plum">
                      <Trash2 className="size-[18px]" />
                    </button>
                  </td>
                </tr>
              ))}
            </Tabla>
          </div>
        </Tarjeta>

        <Tarjeta className="h-fit space-y-3">
          <label className="block text-[13px] font-semibold">
            Proveedor
            <div className="flex gap-2">
              <select value={proveedor} onChange={(e) => setProveedor(e.target.value)} className={campo}>
                <option value="">Sin proveedor</option>
                {proveedores.filter((p) => p.activo).map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
              <button type="button" onClick={() => setNuevoProveedor(true)} aria-label="Agregar un proveedor nuevo" className="mt-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-mint text-teal">
                <Plus className="size-5" />
              </button>
            </div>
          </label>
          <label className="block text-[13px] font-semibold">Factura del proveedor<input value={factura} onChange={(e) => setFactura(e.target.value)} placeholder="Ej. FE-1234 (opcional)" className={campo} /></label>
          <label className="block text-[13px] font-semibold">Fecha<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} /></label>
          <div className="grid grid-cols-2 gap-2">
            {(["contado", "credito"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setForma(f)}
                className={cn("cursor-pointer rounded-[12px] border-2 py-2.5 text-[14px] font-bold", forma === f ? "border-teal bg-mint text-teal" : "border-black/10")}
              >
                {f === "contado" ? "CONTADO" : "CRÉDITO"}
              </button>
            ))}
          </div>
          {forma === "contado" ? (
            <label className="block text-[13px] font-semibold">
              Se pagó con
              <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>
                {METODOS_PAGO.map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
          ) : (
            <label className="block text-[13px] font-semibold">Fecha para pagar<input type="date" value={vence} onChange={(e) => setVence(e.target.value)} className={campo} /></label>
          )}
          <div className="flex items-baseline justify-between border-t border-black/10 pt-3">
            <span className="text-body">Total</span>
            <span className="text-[24px] font-bold">{formatoPesos(total)}</span>
          </div>
          {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}
          <Boton onClick={guardar} disabled={guardando || lineas.length === 0} className="w-full py-3 text-[15px]">
            {guardando && <Loader2 className="size-4 animate-spin" />}
            Comprar
          </Boton>
        </Tarjeta>
      </div>
      {nuevoProveedor && (
        <EditorProveedor
          proveedor={{ nombre: "", documento: "", telefono: "", vendedor: "", celular_vendedor: "", forma_pago: "contado", activo: true }}
          alCerrar={() => setNuevoProveedor(false)}
          alGuardar={(p) => {
            setNuevoProveedor(false);
            setVersionProv((v) => v + 1);
            setProveedor(p.id);
            setForma(p.forma_pago);
          }}
        />
      )}
    </div>
  );
}

type Compra = {
  numero: number;
  factura: string;
  fecha: string;
  forma: "contado" | "credito";
  total: number;
  anulada: boolean;
  motivo_anulacion: string;
  creado_en: string;
  proveedores: { nombre: string } | null;
};
type ItemCompra = { id: number; nombre: string; cantidad: number; costo_unitario: number; subtotal: number };
const POR_PAGINA = 10;

export function HistorialComprasPanel() {
  const [compras, setCompras] = useState<Compra[]>([]);
  const [desde, setDesde] = useState(() => hoyBogota().slice(0, 8) + "01");
  const [hasta, setHasta] = useState(hoyBogota());
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [version, setVersion] = useState(0);
  const [viendo, setViendo] = useState<Compra | null>(null);

  useEffect(() => {
    supabase
      .from("compras")
      .select("numero, factura, fecha, forma, total, anulada, motivo_anulacion, creado_en, proveedores(nombre)")
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .order("numero", { ascending: false })
      .then(({ data }) => setCompras((data as unknown as Compra[]) ?? []));
  }, [desde, hasta, version]);

  const lista = compras.filter((c) => {
    const q = buscar.trim().toLowerCase();
    return !q || `${c.numero} ${c.factura} ${c.proveedores?.nombre ?? ""}`.toLowerCase().includes(q);
  });
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const totalPeriodo = lista.filter((c) => !c.anulada).reduce((s, c) => s + c.total, 0);

  return (
    <div>
      <Encabezado titulo="Historial de compras" subtitulo={`Total del periodo (sin anuladas): ${formatoPesos(totalPeriodo)}`}>
        <Boton
          variante="secundario"
          onClick={() =>
            descargarCSV("compras.csv", [
              ["No.", "Fecha", "Proveedor", "Factura", "Forma", "Total", "Estado"],
              ...lista.map((c) => [c.numero, c.fecha, c.proveedores?.nombre ?? "", c.factura, c.forma, c.total, c.anulada ? "ANULADA" : "Activa"]),
            ])
          }
        >
          Exportar a Excel
        </Boton>
      </Encabezado>
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Fecha inicial"><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={campo} /></Filtro>
          <Filtro etiqueta="Fecha final"><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} /></Filtro>
          <label className="ml-auto flex w-full items-center gap-2 rounded-[12px] border-2 border-black/10 px-3 sm:w-[300px]">
            <Search className="size-4 text-body" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar por número, factura o proveedor" aria-label="Buscar compras" className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none" />
          </label>
        </div>
        <div className="mt-4">
          <Tabla
            vacio="No hay compras en esas fechas"
            columnas={[{ titulo: "Item" }, { titulo: "No." }, { titulo: "Fecha" }, { titulo: "Proveedor" }, { titulo: "Factura" }, { titulo: "Forma" }, { titulo: "Total" }, { titulo: "Estado" }, { titulo: "Acción" }]}
          >
            {lista.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA).map((c, i) => (
              <tr key={c.numero} className={cn(c.anulada && "text-body line-through decoration-plum/40")}>
                <td className="text-center">{(paginaActual - 1) * POR_PAGINA + i + 1}</td>
                <td className="text-center font-semibold">{c.numero}</td>
                <td className="text-center">{fechaCorta(c.fecha)}</td>
                <td>{c.proveedores?.nombre ?? "Sin proveedor"}</td>
                <td className="text-center">{c.factura || "—"}</td>
                <td className="text-center">{c.forma === "credito" ? "CRÉDITO" : "CONTADO"}</td>
                <td className="text-right font-semibold">{formatoPesos(c.total)}</td>
                <td className="text-center">{c.anulada ? <span className="font-semibold text-plum no-underline">ANULADA</span> : <span className="font-semibold text-leaf">Activa</span>}</td>
                <td className="text-center">
                  <button type="button" onClick={() => setViendo(c)} aria-label={`Ver compra ${c.numero}`} className="cursor-pointer text-teal">
                    <Eye className="size-[18px]" />
                  </button>
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion pagina={paginaActual} total={lista.length} porPagina={POR_PAGINA} etiqueta="compras" alCambiar={setPagina} />
        </div>
      </Tarjeta>
      {viendo && <DetalleCompra compra={viendo} alCerrar={() => setViendo(null)} alCambiar={() => { setViendo(null); setVersion((v) => v + 1); }} />}
    </div>
  );
}

function DetalleCompra({ compra, alCerrar, alCambiar }: { compra: Compra; alCerrar: () => void; alCambiar: () => void }) {
  const [items, setItems] = useState<ItemCompra[]>([]);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("compra_items")
      .select("id, nombre, cantidad, costo_unitario, subtotal")
      .eq("compra_numero", compra.numero)
      .order("id")
      .then(({ data }) => setItems((data as ItemCompra[]) ?? []));
  }, [compra.numero]);

  async function anular() {
    if (!window.confirm(`¿Anular la compra No. ${compra.numero}? Se resta del stock lo que entró.`)) return;
    const { error: err } = await supabase.rpc("anular_compra", { p_numero: compra.numero, p_motivo: motivo });
    if (err) setError(err.message);
    else alCambiar();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={alCerrar}>
      <aside role="dialog" aria-modal="true" aria-label={`Compra ${compra.numero}`} onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-[520px] overflow-y-auto bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[22px] font-bold">Compra No. {compra.numero}</h2>
            <p className="text-[13px] text-body">{compra.proveedores?.nombre ?? "Sin proveedor"} · {fechaHora(compra.creado_en)}</p>
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        <ul className="mt-5 divide-y divide-black/5 text-[14px]">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3 py-2.5">
              <span><b>{i.nombre}</b><span className="block text-body">{i.cantidad} × {formatoPesos(i.costo_unitario)}</span></span>
              <span className="font-semibold">{formatoPesos(i.subtotal)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex justify-between border-t border-black/10 pt-3 text-[17px] font-bold"><span>Total</span><span>{formatoPesos(compra.total)}</span></p>
        {compra.anulada ? (
          <Aviso>Anulada: {compra.motivo_anulacion}</Aviso>
        ) : (
          <div className="mt-6 rounded-[14px] bg-plum-soft p-4">
            <label className="block text-[13px] font-semibold">
              Motivo de la anulación
              <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. La factura se registró dos veces" className={campo} />
            </label>
            <Boton variante="peligro" className="mt-3" onClick={anular} disabled={motivo.trim().length < 3}>Anular compra</Boton>
          </div>
        )}
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
      </aside>
    </div>
  );
}
