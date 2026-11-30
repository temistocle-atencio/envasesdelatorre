"use client";

import { Copy, Plus, SquarePen, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { formatoPesos, METODOS_PAGO } from "@/lib/tienda";
import { useProveedores } from "./proveedores";
import { Encabezado, fechaCorta, Filtro, hoyBogota, Tabla } from "./tabla";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type CategoriaGasto = { id: string; nombre: string; activa: boolean };

function useCategoriasGasto() {
  const [categorias, setCategorias] = useState<CategoriaGasto[]>([]);
  useEffect(() => {
    supabase
      .from("gasto_categorias")
      .select("*")
      .order("nombre")
      .then(({ data }) => setCategorias((data as CategoriaGasto[]) ?? []));
  }, []);
  return categorias;
}

const mesActual = () => hoyBogota().slice(0, 7);
const sumarMeses = (mes: string, n: number) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const nombreMes = (mes: string) =>
  new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-01T00:00:00Z`));
const ultimoDia = (mes: string) => {
  const [a, m] = mes.split("-").map(Number);
  return `${mes}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, "0")}`;
};

// ---------------- Gastos fijos ----------------

type GastoFijo = {
  id: string;
  descripcion: string;
  categoria_id: string | null;
  proveedor_id: string | null;
  valor: number;
  dia_pago: number;
  metodo: string;
  activo: boolean;
  ultimo_pago: string | null;
  gasto_categorias: { nombre: string } | null;
  proveedores: { nombre: string } | null;
};

export function GastosFijosPanel() {
  const categorias = useCategoriasGasto();
  const proveedores = useProveedores();
  const [fijos, setFijos] = useState<GastoFijo[]>([]);
  const [version, setVersion] = useState(0);
  const [editando, setEditando] = useState<Partial<GastoFijo> | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  useEffect(() => {
    supabase
      .from("gastos_fijos")
      .select("*, gasto_categorias(nombre), proveedores(nombre)")
      .order("dia_pago")
      .then(({ data }) => setFijos((data as unknown as GastoFijo[]) ?? []));
  }, [version]);

  const mes = mesActual();
  const pagadoEsteMes = (f: GastoFijo) => !!f.ultimo_pago && f.ultimo_pago.slice(0, 7) === mes;
  const total = fijos.filter((f) => f.activo).reduce((s, f) => s + f.valor, 0);

  async function pagar(f: GastoFijo) {
    if (!window.confirm(`Se registra un gasto de ${formatoPesos(f.valor)} (${f.descripcion}) pagado con ${f.metodo}. ¿Seguir?`)) return;
    const { data, error } = await supabase.rpc("pagar_gasto_fijo", { p_id: f.id, p_metodo: f.metodo });
    setMensaje(error ? { tipo: "error", texto: `No se pudo pagar: ${error.message}` } : { tipo: "ok", texto: `Pagado: quedó como gasto No. ${data}.` });
    setVersion((v) => v + 1);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    const datos = {
      descripcion: editando.descripcion,
      categoria_id: editando.categoria_id || null,
      proveedor_id: editando.proveedor_id || null,
      valor: editando.valor,
      dia_pago: editando.dia_pago ?? 1,
      metodo: editando.metodo ?? "Efectivo",
      activo: editando.activo ?? true,
    };
    const r = editando.id ? await supabase.from("gastos_fijos").update(datos).eq("id", editando.id) : await supabase.from("gastos_fijos").insert(datos);
    if (r.error) return setMensaje({ tipo: "error", texto: r.error.message });
    setEditando(null);
    setMensaje({ tipo: "ok", texto: "Gasto fijo guardado." });
    setVersion((v) => v + 1);
  }

  async function quitar(f: GastoFijo) {
    if (!window.confirm(`¿Quitar el gasto fijo "${f.descripcion}"? Los pagos anteriores se conservan.`)) return;
    const { error } = await supabase.from("gastos_fijos").delete().eq("id", f.id);
    if (error) setMensaje({ tipo: "error", texto: error.message });
    else setVersion((v) => v + 1);
  }

  return (
    <div>
      <Encabezado titulo="Gastos fijos" subtitulo={`Lo que se paga todos los meses · TOTAL GASTOS FIJOS: ${formatoPesos(total)}`}>
        <Boton onClick={() => setEditando({ dia_pago: 1, metodo: "Efectivo", activo: true })}>
          <Plus className="size-4" />
          Nuevo gasto fijo
        </Boton>
      </Encabezado>
      {mensaje && <div className="mb-4"><Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso></div>}
      <Tarjeta className="p-4 sm:p-5">
        <Tabla
          vacio="No hay gastos fijos. Agrega el arriendo, los servicios o la nómina."
          columnas={[{ titulo: "Item" }, { titulo: "Descripción", className: "min-w-[200px]" }, { titulo: "Categoría" }, { titulo: "Proveedor" }, { titulo: "Se paga el día" }, { titulo: "Valor" }, { titulo: "Este mes" }, { titulo: "Acción" }]}
        >
          {fijos.map((f, i) => {
            const pagado = pagadoEsteMes(f);
            const vencido = !pagado && Number(hoyBogota().slice(8, 10)) > f.dia_pago;
            return (
              <tr key={f.id} className={cn(!f.activo && "opacity-50")}>
                <td className="text-center">{i + 1}</td>
                <td>{f.descripcion}</td>
                <td className="text-center">{f.gasto_categorias?.nombre ?? "—"}</td>
                <td>{f.proveedores?.nombre ?? "Sin proveedor"}</td>
                <td className="text-center">{f.dia_pago}</td>
                <td className="text-right font-semibold">{formatoPesos(f.valor)}</td>
                <td className="text-center">
                  {pagado ? (
                    <span className="font-semibold text-leaf">Pagado {fechaCorta(f.ultimo_pago as string)}</span>
                  ) : f.activo ? (
                    <Boton className={cn("px-3 py-1.5 text-[13px]", vencido && "bg-plum hover:bg-plum-dark")} onClick={() => pagar(f)}>
                      Pagar{vencido ? " (atrasado)" : ""}
                    </Boton>
                  ) : (
                    "Inactivo"
                  )}
                </td>
                <td>
                  <span className="flex justify-center gap-1">
                    <button type="button" onClick={() => setEditando(f)} aria-label={`Editar ${f.descripcion}`} className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-teal hover:bg-mint"><SquarePen className="size-[18px]" /></button>
                    <button type="button" onClick={() => quitar(f)} aria-label={`Quitar ${f.descripcion}`} className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-plum hover:bg-plum-soft"><Trash2 className="size-[18px]" /></button>
                  </span>
                </td>
              </tr>
            );
          })}
        </Tabla>
      </Tarjeta>

      {editando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setEditando(null)}>
          <form onSubmit={guardar} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Gasto fijo" className="w-full max-w-[540px] rounded-[20px] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold">{editando.id ? "Actualizar gasto fijo" : "Nuevo gasto fijo"}</h2>
              <button type="button" onClick={() => setEditando(null)} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-[13px] font-semibold sm:col-span-2">Descripción *<input required minLength={3} value={editando.descripcion ?? ""} onChange={(e) => setEditando({ ...editando, descripcion: e.target.value })} placeholder="Ej. Arriendo del local" className={campo} /></label>
              <label className="text-[13px] font-semibold">
                Categoría
                <select value={editando.categoria_id ?? ""} onChange={(e) => setEditando({ ...editando, categoria_id: e.target.value })} className={campo}>
                  <option value="">Sin categoría</option>
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </label>
              <label className="text-[13px] font-semibold">
                Proveedor
                <select value={editando.proveedor_id ?? ""} onChange={(e) => setEditando({ ...editando, proveedor_id: e.target.value })} className={campo}>
                  <option value="">Sin proveedor</option>
                  {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </label>
              <label className="text-[13px] font-semibold">Valor *<input type="number" required min={1} value={editando.valor ?? ""} onChange={(e) => setEditando({ ...editando, valor: Number(e.target.value) })} className={campo} /></label>
              <label className="text-[13px] font-semibold">Se paga el día<input type="number" min={1} max={31} value={editando.dia_pago ?? 1} onChange={(e) => setEditando({ ...editando, dia_pago: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })} className={campo} /></label>
              <label className="text-[13px] font-semibold">
                Método de pago
                <select value={editando.metodo ?? "Efectivo"} onChange={(e) => setEditando({ ...editando, metodo: e.target.value })} className={campo}>{METODOS_PAGO.map((m) => <option key={m}>{m}</option>)}</select>
              </label>
              <label className="flex items-center gap-2 pt-6 text-[13px] font-semibold">
                <input type="checkbox" checked={editando.activo ?? true} onChange={(e) => setEditando({ ...editando, activo: e.target.checked })} className="size-4 accent-teal" />
                Activo
              </label>
            </div>
            <div className="mt-5 flex gap-2">
              <Boton type="submit">Guardar</Boton>
              <Boton type="button" variante="suave" onClick={() => setEditando(null)}>Cancelar</Boton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ---------------- Presupuesto ----------------

export function PresupuestoPanel() {
  const categorias = useCategoriasGasto();
  const [mes, setMes] = useState(mesActual());
  const [presupuesto, setPresupuesto] = useState<Record<string, number>>({});
  const [gastado, setGastado] = useState<Record<string, number>>({});
  const [borrador, setBorrador] = useState<Record<string, string>>({});
  const [version, setVersion] = useState(0);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("presupuestos").select("categoria_id, valor").eq("mes", `${mes}-01`),
      supabase.from("gastos").select("categoria_id, valor").eq("anulado", false).gte("fecha", `${mes}-01`).lte("fecha", ultimoDia(mes)),
    ]).then(([p, g]) => {
      const pres = Object.fromEntries((p.data ?? []).map((x) => [x.categoria_id as string, x.valor as number]));
      setPresupuesto(pres);
      setBorrador(Object.fromEntries(Object.entries(pres).map(([k, v]) => [k, String(v)])));
      const gas: Record<string, number> = {};
      for (const x of g.data ?? []) gas[(x.categoria_id as string) ?? "sin"] = (gas[(x.categoria_id as string) ?? "sin"] ?? 0) + (x.valor as number);
      setGastado(gas);
    });
  }, [mes, version]);

  async function guardar() {
    const filas = categorias
      .filter((c) => borrador[c.id] !== undefined && borrador[c.id] !== "")
      .map((c) => ({ mes: `${mes}-01`, categoria_id: c.id, valor: Math.max(0, Number(borrador[c.id]) || 0) }));
    const vacias = categorias.filter((c) => presupuesto[c.id] !== undefined && (borrador[c.id] ?? "") === "").map((c) => c.id);
    if (vacias.length) await supabase.from("presupuestos").delete().eq("mes", `${mes}-01`).in("categoria_id", vacias);
    const { error } = filas.length ? await supabase.from("presupuestos").upsert(filas) : { error: null };
    setMensaje(error ? { tipo: "error", texto: `No se pudo guardar: ${error.message}` } : { tipo: "ok", texto: "Presupuesto guardado." });
    setVersion((v) => v + 1);
  }

  async function copiarAnterior() {
    const { data } = await supabase.from("presupuestos").select("categoria_id, valor").eq("mes", `${sumarMeses(mes, -1)}-01`);
    if (!data?.length) return setMensaje({ tipo: "error", texto: "No había nada que copiar del mes anterior." });
    setBorrador((b) => ({ ...b, ...Object.fromEntries(data.map((x) => [x.categoria_id as string, String(x.valor)])) }));
    setMensaje({ tipo: "ok", texto: "Copiado del mes anterior. Revisa y oprime «Guardar presupuesto»." });
  }

  const totalPres = Object.values(presupuesto).reduce((s, v) => s + v, 0);
  const totalGas = Object.values(gastado).reduce((s, v) => s + v, 0);

  return (
    <div className="max-w-[980px]">
      <Encabezado titulo="Presupuesto de gastos" subtitulo="Lo que se piensa gastar cada mes, comparado con lo gastado (sin los anulados)" />
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Mes"><input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className={campo} /></Filtro>
          <Boton variante="secundario" onClick={copiarAnterior}><Copy className="size-4" />Copiar del mes anterior</Boton>
          <Boton className="ml-auto" onClick={guardar}>Guardar presupuesto</Boton>
        </div>
        {mensaje && <div className="mt-3"><Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso></div>}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { t: `Presupuestado · ${nombreMes(mes)}`, v: totalPres, c: "text-teal" },
            { t: "Gastado", v: totalGas, c: "text-plum" },
            { t: "Queda", v: totalPres - totalGas, c: totalPres - totalGas >= 0 ? "text-leaf" : "text-plum" },
          ].map((x) => (
            <div key={x.t} className="rounded-[16px] bg-[#f6f7f7] p-4">
              <p className="text-[13px] text-body first-letter:uppercase">{x.t}</p>
              <p className={cn("text-[22px] font-bold", x.c)}>{formatoPesos(x.v)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Tabla columnas={[{ titulo: "Categoría", className: "min-w-[180px]" }, { titulo: "Presupuestado" }, { titulo: "Gastado" }, { titulo: "Queda" }, { titulo: "Uso" }]}>
            {categorias.map((c) => {
              const pres = presupuesto[c.id];
              const gas = gastado[c.id] ?? 0;
              const uso = pres ? Math.round((gas / pres) * 100) : null;
              return (
                <tr key={c.id}>
                  <td>{c.nombre}</td>
                  <td className="w-[170px]">
                    <input
                      type="number"
                      min={0}
                      aria-label={`Presupuesto de ${c.nombre}`}
                      value={borrador[c.id] ?? ""}
                      onChange={(e) => setBorrador({ ...borrador, [c.id]: e.target.value })}
                      placeholder="Sin presupuesto"
                      className={cn(campo, "mt-0 px-2 text-right")}
                    />
                  </td>
                  <td className="text-right">{formatoPesos(gas)}</td>
                  <td className={cn("text-right font-semibold", pres !== undefined && pres - gas < 0 && "text-plum")}>{pres !== undefined ? formatoPesos(pres - gas) : "—"}</td>
                  <td className="w-[160px]">
                    {uso !== null && (
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-mint">
                          <div className={cn("h-2 rounded-full", uso > 100 ? "bg-plum" : uso > 80 ? "bg-[#d9a13b]" : "bg-teal")} style={{ width: `${Math.min(100, uso)}%` }} />
                        </div>
                        <span className={cn("w-[44px] text-right text-[12px] font-semibold", uso > 100 && "text-plum")}>{uso}%</span>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </Tabla>
        </div>
      </Tarjeta>
    </div>
  );
}

// ---------------- Gastos por categoría ----------------

export function GastosPorCategoriaPanel() {
  const categorias = useCategoriasGasto();
  const [desde, setDesde] = useState(() => `${mesActual()}-01`);
  const [hasta, setHasta] = useState(hoyBogota());
  const [actual, setActual] = useState<{ categoria_id: string | null; valor: number }[]>([]);
  const [anterior, setAnterior] = useState<{ categoria_id: string | null; valor: number }[]>([]);
  const [ventas, setVentas] = useState(0);

  // El periodo anterior tiene la misma cantidad de días, justo antes de "desde".
  const previo = useMemo(() => {
    const d = new Date(`${desde}T00:00:00Z`).getTime();
    const h = new Date(`${hasta}T00:00:00Z`).getTime();
    const dias = Math.max(0, Math.round((h - d) / 86400000));
    const fin = new Date(d - 86400000);
    const ini = new Date(fin.getTime() - dias * 86400000);
    return { desde: ini.toISOString().slice(0, 10), hasta: fin.toISOString().slice(0, 10) };
  }, [desde, hasta]);

  useEffect(() => {
    Promise.all([
      supabase.from("gastos").select("categoria_id, valor").eq("anulado", false).gte("fecha", desde).lte("fecha", hasta),
      supabase.from("gastos").select("categoria_id, valor").eq("anulado", false).gte("fecha", previo.desde).lte("fecha", previo.hasta),
      supabase.from("movimientos").select("valor").eq("tipo", "cobro_pedido").eq("anulado", false).gte("fecha", `${desde}T00:00:00-05:00`).lte("fecha", `${hasta}T23:59:59-05:00`),
    ]).then(([a, b, v]) => {
      setActual((a.data as { categoria_id: string | null; valor: number }[]) ?? []);
      setAnterior((b.data as { categoria_id: string | null; valor: number }[]) ?? []);
      setVentas((v.data ?? []).reduce((s, x) => s + (x.valor as number), 0));
    });
  }, [desde, hasta, previo]);

  const agrupar = (l: { categoria_id: string | null; valor: number }[]) => {
    const r: Record<string, { total: number; cantidad: number }> = {};
    for (const x of l) {
      const k = x.categoria_id ?? "sin";
      r[k] = { total: (r[k]?.total ?? 0) + x.valor, cantidad: (r[k]?.cantidad ?? 0) + 1 };
    }
    return r;
  };
  const a = agrupar(actual);
  const b = agrupar(anterior);
  const total = actual.reduce((s, x) => s + x.valor, 0);
  const filas = Object.entries(a)
    .map(([k, v]) => ({ id: k, nombre: k === "sin" ? "Sin categoría" : (categorias.find((c) => c.id === k)?.nombre ?? "—"), ...v, antes: b[k]?.total ?? 0 }))
    .sort((x, y) => y.total - x.total);

  return (
    <div className="max-w-[980px]">
      <Encabezado titulo="Gastos por categoría" subtitulo="En qué se va la plata, comparado con el periodo anterior (sin los anulados)" />
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Fecha inicial"><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={campo} /></Filtro>
          <Filtro etiqueta="Fecha final"><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} /></Filtro>
          <p className="pb-3 text-[12px] text-body">Periodo anterior: {fechaCorta(previo.desde)} – {fechaCorta(previo.hasta)}</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { t: "Total gastos", v: total, c: "text-plum" },
            { t: "Ventas cobradas en esas fechas", v: ventas, c: "text-leaf" },
            { t: "Lo que queda", v: ventas - total, c: ventas - total >= 0 ? "text-teal" : "text-plum" },
          ].map((x) => (
            <div key={x.t} className="rounded-[16px] bg-[#f6f7f7] p-4">
              <p className="text-[13px] text-body">{x.t}</p>
              <p className={cn("text-[22px] font-bold", x.c)}>{formatoPesos(x.v)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Tabla vacio="No hay gastos entre esas fechas." columnas={[{ titulo: "Item" }, { titulo: "Categoría", className: "min-w-[180px]" }, { titulo: "Cantidad" }, { titulo: "Total" }, { titulo: "% del total" }, { titulo: "Periodo anterior" }, { titulo: "Cambio" }]}>
            {filas.map((f, i) => {
              const cambio = f.antes ? Math.round(((f.total - f.antes) / f.antes) * 100) : null;
              return (
                <tr key={f.id}>
                  <td className="text-center">{i + 1}</td>
                  <td>
                    {f.nombre}
                    <div className="mt-1 h-1.5 rounded-full bg-mint">
                      <div className="h-1.5 rounded-full bg-plum" style={{ width: `${total ? (f.total / total) * 100 : 0}%` }} />
                    </div>
                  </td>
                  <td className="text-center">{f.cantidad}</td>
                  <td className="text-right font-semibold">{formatoPesos(f.total)}</td>
                  <td className="text-center">{total ? Math.round((f.total / total) * 100) : 0}%</td>
                  <td className="text-right text-body">{formatoPesos(f.antes)}</td>
                  <td className={cn("text-center font-semibold", cambio !== null && (cambio > 0 ? "text-plum" : "text-leaf"))}>
                    {cambio === null ? "Nuevo" : `${cambio > 0 ? "+" : ""}${cambio}%`}
                  </td>
                </tr>
              );
            })}
          </Tabla>
        </div>
      </Tarjeta>
    </div>
  );
}
