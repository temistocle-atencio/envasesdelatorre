"use client";

import Image from "next/image";
import { Loader2, Minus, PauseCircle, Plus, Printer, Search, StickyNote, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase, urlFoto } from "@/lib/supabase";
import { enlaceWhatsAppCliente, formatoPesos, METODOS_PAGO, type Categoria, type Producto } from "@/lib/tienda";
import { CategoryIcon } from "../category-icon";
import { address, brand } from "../data";
import { WhatsAppIcon } from "../whatsapp-icon";
import { fechaHora, hoyBogota } from "./tabla";
import { Aviso, Boton, campo } from "./ui";

type Linea = { producto_id: string; nombre: string; precio: number | null; precioManual: number | null; cantidad: number; existencias: number | null; categoria_id: string | null };
type Espera = { id: string; nombre: string; lineas: Linea[]; nota: string; hora: string };
type Recibo = { numero: number; fecha: string; atendio: string; cliente: string; telefono: string; lineas: { nombre: string; cantidad: number; precio: number }[]; total: number; pagos: { metodo: string; valor: number }[]; recibido: number; vueltas: number; fiado: boolean; nota: string };

const CLAVE_ESPERA = "envasesdelatorre-ventas-espera";
const precioDe = (l: Linea) => l.precio ?? l.precioManual ?? 0;

function leerEspera(): Espera[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_ESPERA) || "[]") as Espera[];
  } catch {
    return [];
  }
}

export function VenderPanel({ atiende }: { atiende: string }) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoria, setCategoria] = useState("todas");
  const [buscar, setBuscar] = useState("");
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [nombre, setNombre] = useState("");
  const [nota, setNota] = useState("");
  const [verNota, setVerNota] = useState(false);
  // La caja solo se muestra después de entrar al panel (en el navegador), así que se puede leer de una vez.
  const [enEspera, setEnEspera] = useState<Espera[]>(() => (typeof window === "undefined" ? [] : leerEspera()));
  const [cobrando, setCobrando] = useState(false);
  const [recibo, setRecibo] = useState<Recibo | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [version, setVersion] = useState(0);
  const buscador = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("productos").select("*").eq("activo", true).order("nombre"),
      supabase.from("categorias").select("*").eq("activa", true).order("orden"),
    ]).then(([p, c]) => {
      setProductos((p.data as Producto[]) ?? []);
      setCategorias((c.data as Categoria[]) ?? []);
    });
  }, [version]);

  const guardarEspera = (lista: Espera[]) => {
    setEnEspera(lista);
    try {
      localStorage.setItem(CLAVE_ESPERA, JSON.stringify(lista));
    } catch {
      // sin almacenamiento: las ventas en espera duran solo mientras la página esté abierta
    }
  };

  const visibles = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return productos.filter(
      (p) => (categoria === "todas" || p.categoria_id === categoria) && (!q || `${p.nombre} ${p.codigo_barras} ${p.referencia}`.toLowerCase().includes(q)),
    );
  }, [productos, categoria, buscar]);

  const agregar = useCallback((p: Producto) => {
    if (p.agotado || p.existencias === 0) {
      setAviso({ tipo: "error", texto: `«${p.nombre}» está agotado` });
      return;
    }
    setLineas((l) => {
      const existe = l.find((x) => x.producto_id === p.id);
      if (existe) return l.map((x) => (x.producto_id === p.id ? { ...x, cantidad: x.cantidad + p.multiplo } : x));
      return [...l, { producto_id: p.id, nombre: p.nombre, precio: p.precio, precioManual: null, cantidad: Math.max(p.cantidad_minima, p.multiplo), existencias: p.existencias, categoria_id: p.categoria_id }];
    });
    setAviso(null);
  }, []);

  function alEnter() {
    const codigo = buscar.trim();
    if (!codigo) return;
    const exacto = productos.find((p) => p.codigo_barras && p.codigo_barras === codigo);
    if (exacto) {
      agregar(exacto);
      setBuscar("");
    } else if (visibles.length === 1) {
      agregar(visibles[0]);
      setBuscar("");
    } else if (/^\d{6,}$/.test(codigo)) {
      setAviso({ tipo: "error", texto: `No hay ningún producto con el código ${codigo}` });
    }
  }

  const cambiarCantidad = (id: string, n: number) => setLineas((l) => l.map((x) => (x.producto_id === id ? { ...x, cantidad: Math.max(1, n || 1) } : x)));
  const total = lineas.reduce((s, l) => s + precioDe(l) * l.cantidad, 0);
  const sinPrecio = lineas.some((l) => l.precio === null && l.precioManual === null);
  const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);

  const nueva = () => {
    setLineas([]);
    setNombre("");
    setNota("");
    setVerNota(false);
  };

  function ponerEnEspera() {
    if (lineas.length === 0) return;
    guardarEspera([...enEspera, { id: crypto.randomUUID(), nombre: nombre || `Venta ${enEspera.length + 1}`, lineas, nota, hora: new Date().toISOString() }]);
    nueva();
    setAviso({ tipo: "ok", texto: "La venta quedó en espera. Retómala abajo cuando el cliente vuelva." });
  }

  function retomar(e: Espera) {
    if (lineas.length > 0) guardarEspera([...enEspera.filter((x) => x.id !== e.id), { id: crypto.randomUUID(), nombre: nombre || "Venta en pantalla", lineas, nota, hora: new Date().toISOString() }]);
    else guardarEspera(enEspera.filter((x) => x.id !== e.id));
    setLineas(e.lineas);
    setNombre(e.nombre.startsWith("Venta ") ? "" : e.nombre);
    setNota(e.nota);
  }

  // Atajos de teclado como en la caja de escritorio: F2 buscar, F8 en espera, F12 pagar.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (cobrando || recibo) return;
      if (ev.key === "F2") {
        ev.preventDefault();
        buscador.current?.focus();
      } else if (ev.key === "F8") {
        ev.preventDefault();
        ponerEnEspera();
      } else if (ev.key === "F12") {
        ev.preventDefault();
        if (lineas.length && !sinPrecio) setCobrando(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Catálogo */}
      <section className="min-w-0 rounded-[20px] bg-white p-4 shadow-[0_4px_16px_rgba(42,42,42,0.06)]">
        <div className="flex items-center gap-2 rounded-[12px] border-2 border-teal/40 bg-white px-3 focus-within:border-teal">
          <Search className="size-5 text-teal" />
          <input
            ref={buscador}
            autoFocus
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                alEnter();
              }
            }}
            placeholder="Escanee el código o escriba el nombre   (F2)"
            aria-label="Escanee el código o escriba el nombre"
            className="min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none"
          />
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {[{ id: "todas", nombre: "Todos" }, ...categorias].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoria(c.id)}
              className={cn("shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold", categoria === c.id ? "bg-teal text-white" : "bg-mint text-teal")}
            >
              {c.nombre}
            </button>
          ))}
        </div>
        {aviso && <div className="mt-3"><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></div>}
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
          {visibles.map((p) => {
            const foto = urlFoto(p.imagen);
            const agotado = p.agotado || p.existencias === 0;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => agregar(p)}
                  disabled={agotado}
                  className="flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[14px] border border-black/10 text-left transition-shadow hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="relative flex h-[88px] items-center justify-center bg-plum-soft text-plum">
                    {foto ? <Image src={foto} alt="" fill unoptimized sizes="200px" className="object-cover" /> : <CategoryIcon categoria={p.categoria_id} className="size-9" strokeWidth={1.4} />}
                  </span>
                  <span className="flex flex-1 flex-col p-2.5">
                    <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{p.nombre}</span>
                    <span className="mt-auto pt-1 text-[14px] font-bold text-plum">{p.precio !== null ? formatoPesos(p.precio) : "Sin precio"}</span>
                    <span className="text-[11px] text-body">{agotado ? "Agotado" : p.existencias !== null ? `Stock ${p.existencias}` : ""}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {visibles.length === 0 && <p className="py-10 text-center text-body">No hay productos con «{buscar}». Si es un código, oprima Enter.</p>}
      </section>

      {/* Venta */}
      <section className="flex min-h-[560px] flex-col rounded-[20px] bg-white shadow-[0_4px_16px_rgba(42,42,42,0.06)] xl:sticky xl:top-6 xl:max-h-[calc(100vh-48px)]">
        <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
          <div>
            <h2 className="text-[18px] font-bold">Venta</h2>
            <p className="text-[12px] text-body">Atiende {atiende}</p>
          </div>
          <span className="rounded-full bg-mint px-3 py-1 text-[12px] font-semibold text-teal">{unidades} und.</span>
        </div>
        <div className="px-4 pt-3">
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="¿A nombre de quién? (opcional)" aria-label="A nombre de quién" className={cn(campo, "mt-0")} />
        </div>
        <ul className="flex-1 divide-y divide-black/5 overflow-y-auto px-4 py-2">
          {lineas.length === 0 && <li className="py-14 text-center text-[14px] text-body">Escanee un producto o tóquelo para agregarlo</li>}
          {lineas.map((l) => (
            <li key={l.producto_id} className="py-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[14px] leading-snug font-semibold">{l.nombre}</p>
                <button type="button" onClick={() => setLineas((x) => x.filter((y) => y.producto_id !== l.producto_id))} aria-label={`Quitar ${l.nombre} de la venta`} className="cursor-pointer text-body hover:text-plum">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <div className="flex h-9 items-center rounded-full border-2 border-mint">
                  <button type="button" aria-label="Menos" onClick={() => cambiarCantidad(l.producto_id, l.cantidad - 1)} className="flex size-8 cursor-pointer items-center justify-center text-teal"><Minus className="size-4" /></button>
                  <input type="number" value={l.cantidad} min={1} aria-label={`Cantidad de ${l.nombre}`} onChange={(e) => cambiarCantidad(l.producto_id, Number(e.target.value))} className="w-12 bg-transparent text-center text-[14px] font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
                  <button type="button" aria-label="Más" onClick={() => cambiarCantidad(l.producto_id, l.cantidad + 1)} className="flex size-8 cursor-pointer items-center justify-center text-teal"><Plus className="size-4" /></button>
                </div>
                {l.precio === null ? (
                  <input
                    type="number"
                    min={0}
                    placeholder="Precio c/u"
                    aria-label={`Precio de ${l.nombre}`}
                    value={l.precioManual ?? ""}
                    onChange={(e) => setLineas((x) => x.map((y) => (y.producto_id === l.producto_id ? { ...y, precioManual: e.target.value === "" ? null : Number(e.target.value) } : y)))}
                    className={cn(campo, "mt-0 w-[120px] border-plum/40 py-1.5 text-right")}
                  />
                ) : (
                  <span className="text-[12px] text-body">{formatoPesos(l.precio)} c/u</span>
                )}
                <span className="w-[90px] text-right font-bold">{formatoPesos(precioDe(l) * l.cantidad)}</span>
              </div>
              {l.existencias !== null && l.cantidad > l.existencias && <p className="mt-1 text-[12px] font-semibold text-plum">No alcanza: quedan {l.existencias}</p>}
            </li>
          ))}
        </ul>
        {verNota && (
          <div className="px-4 pb-2">
            <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Nota de la venta (sale en el recibo)" aria-label="Nota de la venta" className={cn(campo, "mt-0")} />
          </div>
        )}
        <div className="border-t border-black/5 px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-body">Total</span>
            <span className="text-[28px] font-bold">{formatoPesos(total)}</span>
          </div>
          {sinPrecio && <p className="text-[12px] font-semibold text-plum">Escribe el precio de los productos sin precio para cobrar.</p>}
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Boton variante="suave" onClick={() => setVerNota((v) => !v)} className="px-2 text-[13px]"><StickyNote className="size-4" />Nota</Boton>
            <Boton variante="suave" onClick={ponerEnEspera} disabled={!lineas.length} className="px-2 text-[13px]"><PauseCircle className="size-4" />En espera</Boton>
            <Boton variante="peligro" onClick={() => lineas.length && window.confirm("¿Cancelar esta venta?") && nueva()} disabled={!lineas.length} className="px-2 text-[13px]"><X className="size-4" />Cancelar</Boton>
          </div>
          <button
            type="button"
            onClick={() => setCobrando(true)}
            disabled={!lineas.length || sinPrecio}
            className="mt-2 w-full cursor-pointer rounded-[14px] bg-plum py-4 text-[18px] font-bold text-white transition-colors hover:bg-plum-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            Pagar (F12)
          </button>
        </div>
        {enEspera.length > 0 && (
          <div className="border-t border-black/5 px-4 py-3">
            <p className="text-[12px] font-bold tracking-wide text-body uppercase">En espera</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {enEspera.map((e) => (
                <span key={e.id} className="flex items-center overflow-hidden rounded-full bg-mint text-[13px] font-semibold text-teal">
                  <button type="button" onClick={() => retomar(e)} className="cursor-pointer py-1.5 pr-2 pl-3" title="Retomar esta venta">
                    {e.nombre} · {formatoPesos(e.lineas.reduce((s, l) => s + precioDe(l) * l.cantidad, 0))}
                  </button>
                  <button type="button" onClick={() => guardarEspera(enEspera.filter((x) => x.id !== e.id))} aria-label={`Borrar ${e.nombre}`} className="cursor-pointer py-1.5 pr-3 pl-1">
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {cobrando && (
        <Cobro
          total={total}
          nombre={nombre}
          alCerrar={() => setCobrando(false)}
          alPagar={async (pago) => {
            const { data, error } = await supabase.rpc("registrar_venta", {
              datos: { nombre: pago.fiado ? pago.nombre : nombre, telefono: pago.telefono, nota, fiado: pago.fiado, vence: pago.vence },
              items: lineas.map((l) => ({ producto_id: l.producto_id, cantidad: l.cantidad, precio: l.precio === null ? l.precioManual : null })),
              pagos: pago.pagos,
            });
            if (error) return error.message;
            setRecibo({
              numero: data as number,
              fecha: new Date().toISOString(),
              atendio: atiende,
              cliente: (pago.fiado ? pago.nombre : nombre) || "Consumidor final",
              telefono: pago.telefono,
              lineas: lineas.map((l) => ({ nombre: l.nombre, cantidad: l.cantidad, precio: precioDe(l) })),
              total,
              pagos: pago.pagos,
              recibido: pago.recibido,
              vueltas: pago.vueltas,
              fiado: pago.fiado,
              nota,
            });
            setCobrando(false);
            nueva();
            setVersion((v) => v + 1);
            return null;
          }}
        />
      )}
      {recibo && <ReciboVenta recibo={recibo} alCerrar={() => { setRecibo(null); buscador.current?.focus(); }} />}
    </div>
  );
}

type Pago = { pagos: { metodo: string; valor: number }[]; recibido: number; vueltas: number; fiado: boolean; nombre: string; telefono: string; vence: string };

function Cobro({ total, nombre, alCerrar, alPagar }: { total: number; nombre: string; alCerrar: () => void; alPagar: (p: Pago) => Promise<string | null> }) {
  const [metodo, setMetodo] = useState("Efectivo");
  const [recibido, setRecibido] = useState("");
  const [fiado, setFiado] = useState(false);
  const [abono, setAbono] = useState("");
  const [cliente, setCliente] = useState(nombre);
  const [telefono, setTelefono] = useState("");
  const [vence, setVence] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const efectivo = Number(recibido) || 0;
  const vueltas = metodo === "Efectivo" && !fiado ? Math.max(0, efectivo - total) : 0;
  const falta = metodo === "Efectivo" && !fiado && efectivo > 0 && efectivo < total ? total - efectivo : 0;
  const sugerencias = [...new Set([total, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000])].filter((v) => v >= total).slice(0, 4);

  async function pagar() {
    setError(null);
    if (!fiado && metodo === "Efectivo" && recibido && efectivo < total) return setError(`Faltan ${formatoPesos(total - efectivo)}`);
    const pagos = fiado ? (Number(abono) > 0 ? [{ metodo, valor: Math.min(Number(abono), total) }] : []) : [{ metodo, valor: total }];
    setEnviando(true);
    const err = await alPagar({ pagos, recibido: fiado ? Number(abono) || 0 : metodo === "Efectivo" ? efectivo || total : total, vueltas, fiado, nombre: cliente, telefono, vence });
    setEnviando(false);
    if (err) setError(err);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Información de pago"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") alCerrar();
          if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
            e.preventDefault();
            void pagar();
          }
        }}
        className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-[22px] bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-bold">Información de pago</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar y volver a la venta" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        <p className="mt-3 text-center text-[14px] text-body">Total a pagar</p>
        <p className="text-center text-[40px] leading-tight font-bold text-plum">{formatoPesos(total)}</p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {[false, true].map((f) => (
            <button key={String(f)} type="button" onClick={() => setFiado(f)} className={cn("cursor-pointer rounded-[12px] border-2 py-2.5 text-[14px] font-bold", fiado === f ? "border-teal bg-mint text-teal" : "border-black/10")}>
              {f ? "FIADO" : "PAGA AHORA"}
            </button>
          ))}
        </div>

        <p className="mt-4 text-[13px] font-semibold">Método de pago</p>
        <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {METODOS_PAGO.map((m) => (
            <button key={m} type="button" onClick={() => setMetodo(m)} className={cn("cursor-pointer rounded-[10px] border-2 py-2 text-[12px] font-semibold", metodo === m ? "border-plum bg-plum-soft text-plum" : "border-black/10")}>
              {m}
            </button>
          ))}
        </div>

        {!fiado && metodo === "Efectivo" && (
          <div className="mt-4">
            <label className="block text-[13px] font-semibold">
              Efectivo recibido
              <input autoFocus type="number" min={0} value={recibido} onChange={(e) => setRecibido(e.target.value)} placeholder={String(total)} className={cn(campo, "text-[20px] font-bold")} />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {sugerencias.map((v) => (
                <button key={v} type="button" onClick={() => setRecibido(String(v))} className="cursor-pointer rounded-full bg-black/5 px-3 py-1 text-[13px] font-semibold hover:bg-mint">
                  {formatoPesos(v)}
                </button>
              ))}
            </div>
            <div className={cn("mt-3 flex items-baseline justify-between rounded-[14px] px-4 py-3", falta ? "bg-plum-soft" : "bg-mint")}>
              <span className="font-semibold">{falta ? "Faltan" : "Vueltas"}</span>
              <span className={cn("text-[26px] font-bold", falta ? "text-plum" : "text-teal")}>{formatoPesos(falta || vueltas)}</span>
            </div>
          </div>
        )}

        {fiado && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-[13px] font-semibold">Cliente *<input value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Ej. Marcela, la señora del 4" className={campo} /></label>
            <label className="text-[13px] font-semibold">Celular *<input value={telefono} onChange={(e) => setTelefono(e.target.value)} inputMode="tel" className={campo} /></label>
            <label className="text-[13px] font-semibold">Abono ahora (opcional)<input type="number" min={0} value={abono} onChange={(e) => setAbono(e.target.value)} className={campo} /></label>
            <label className="text-[13px] font-semibold">¿Hasta cuándo paga?<input type="date" min={hoyBogota()} value={vence} onChange={(e) => setVence(e.target.value)} className={campo} /></label>
            <p className="text-[12px] text-body sm:col-span-2">El saldo queda en Cuentas por cobrar a nombre del cliente.</p>
          </div>
        )}

        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <button
          type="button"
          onClick={pagar}
          disabled={enviando}
          className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-plum py-4 text-[17px] font-bold text-white hover:bg-plum-dark disabled:opacity-50"
        >
          {enviando && <Loader2 className="size-5 animate-spin" />}
          {fiado ? "Fiar al cliente" : `Cobrar ${formatoPesos(total)}`}
        </button>
      </div>
    </div>
  );
}

function ReciboVenta({ recibo, alCerrar }: { recibo: Recibo; alCerrar: () => void }) {
  const numero = String(recibo.numero).padStart(4, "0");
  const texto = [
    `*${brand.name}* · Recibo de venta N.º ${numero}`,
    "",
    ...recibo.lineas.map((l) => `${l.cantidad} x ${l.nombre} = ${formatoPesos(l.precio * l.cantidad)}`),
    "",
    `TOTAL: ${formatoPesos(recibo.total)}`,
    recibo.fiado ? `Fiado. Abonado: ${formatoPesos(recibo.pagos.reduce((s, p) => s + p.valor, 0))}` : `Pagado con ${recibo.pagos.map((p) => p.metodo).join(", ")}`,
    "¡Gracias por tu compra!",
  ].join("\n");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => (e.key === "Enter" || e.key === "Escape") && alCerrar();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [alCerrar]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-white print:p-0">
      <div role="dialog" aria-modal="true" aria-label="Comprobante de la venta" className="w-full max-w-[400px] rounded-[22px] bg-white p-6 print:max-w-none print:rounded-none print:p-0">
        <div id="recibo" className="font-mono text-[13px] leading-relaxed text-ink">
          <p className="text-center text-[15px] font-bold">{brand.name.toUpperCase()}</p>
          <p className="text-center">{address}</p>
          <p className="mt-2 text-center font-bold">RECIBO DE VENTA</p>
          <p className="text-center">N.º {numero}</p>
          <p className="mt-2">Fecha: {fechaHora(recibo.fecha)}</p>
          <p>Atendió: {recibo.atendio}</p>
          <p>Cliente: {recibo.cliente}</p>
          <div className="my-2 border-t border-dashed border-ink/40" />
          {recibo.lineas.map((l, i) => (
            <div key={i}>
              <p>{l.nombre}</p>
              <p className="flex justify-between"><span>{l.cantidad} x {formatoPesos(l.precio)}</span><span>{formatoPesos(l.precio * l.cantidad)}</span></p>
            </div>
          ))}
          <div className="my-2 border-t border-dashed border-ink/40" />
          <p className="flex justify-between text-[15px] font-bold"><span>TOTAL</span><span>{formatoPesos(recibo.total)}</span></p>
          {recibo.fiado ? (
            <>
              <p className="flex justify-between"><span>Abonado</span><span>{formatoPesos(recibo.recibido)}</span></p>
              <p className="flex justify-between font-bold"><span>SALDO FIADO</span><span>{formatoPesos(recibo.total - recibo.recibido)}</span></p>
            </>
          ) : (
            <>
              <p className="flex justify-between"><span>{recibo.pagos[0]?.metodo === "Efectivo" ? "Recibido en efectivo" : recibo.pagos[0]?.metodo}</span><span>{formatoPesos(recibo.recibido)}</span></p>
              {recibo.vueltas > 0 && <p className="flex justify-between font-bold"><span>Vueltas</span><span>{formatoPesos(recibo.vueltas)}</span></p>}
            </>
          )}
          {recibo.nota && <p className="mt-2">Nota: {recibo.nota}</p>}
          <div className="my-2 border-t border-dashed border-ink/40" />
          <p className="text-center text-[11px]">Este recibo no es una factura electrónica.</p>
          <p className="text-center">¡Gracias por tu compra!</p>
        </div>
        <div className="mt-5 grid gap-2 print:hidden">
          <Boton onClick={() => window.print()}><Printer className="size-4" />Imprimir recibo</Boton>
          {recibo.telefono && (
            <a href={enlaceWhatsAppCliente(recibo.telefono, texto)} target="_blank" rel="noopener" className="flex items-center justify-center gap-2 rounded-full bg-[#25d366] py-2.5 text-[14px] font-semibold text-white">
              <WhatsAppIcon className="size-4" />
              Enviar recibo por WhatsApp
            </a>
          )}
          <Boton variante="suave" onClick={alCerrar}>Nueva venta (Enter)</Boton>
        </div>
      </div>
    </div>
  );
}
