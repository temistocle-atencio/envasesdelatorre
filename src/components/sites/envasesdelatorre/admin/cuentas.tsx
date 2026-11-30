"use client";

import { Ban, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { enlaceWhatsAppCliente, estados, formatoPesos, METODOS_PAGO, type EstadoPedido } from "@/lib/tienda";
import { WhatsAppIcon } from "../whatsapp-icon";
import { Encabezado, fechaCorta, fechaHora, Filtro, hoyBogota, Tabla } from "./tabla";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type Movimiento = {
  id: number;
  tipo: "cobro_pedido" | "pago_compra" | "pago_gasto";
  pedido_numero: number | null;
  compra_numero: number | null;
  gasto_numero: number | null;
  valor: number;
  metodo: string;
  fecha: string;
  nota: string;
  anulado: boolean;
  motivo_anulacion: string;
};

type PorCobrar = { numero: number; fecha: string; vence: string | null; cliente_nombre: string; cliente_telefono: string; estado: EstadoPedido; total: number; abonado: number };
type PorPagar = { origen: "compra" | "gasto"; numero: number; fecha: string; vence: string | null; tercero: string; documento: string; concepto: string; total: number; abonado: number };

const diasDesde = (fecha: string) => Math.floor((Date.now() - new Date(fecha + "T00:00:00-05:00").getTime()) / 86400000);

function Edad({ dias }: { dias: number }) {
  const color = dias > 90 ? "bg-plum text-white" : dias > 30 ? "bg-plum-soft text-plum" : "bg-mint text-teal";
  return <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", color)}>{dias <= 0 ? "Hoy" : `${dias} días`}</span>;
}

/** Ventana para registrar un abono y ver los abonos anteriores. */
export function Abonar({
  titulo,
  tipo,
  numero,
  saldo,
  campoNumero,
  esAdmin,
  alCerrar,
  alGuardar,
}: {
  titulo: string;
  tipo: Movimiento["tipo"];
  numero: number;
  saldo: number;
  campoNumero: "pedido_numero" | "compra_numero" | "gasto_numero";
  esAdmin: boolean;
  alCerrar: () => void;
  alGuardar: () => void;
}) {
  const [valor, setValor] = useState(String(saldo));
  const [metodo, setMetodo] = useState("Efectivo");
  const [nota, setNota] = useState("");
  const [abonos, setAbonos] = useState<Movimiento[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    supabase
      .from("movimientos")
      .select("*")
      .eq(campoNumero, numero)
      .order("fecha", { ascending: false })
      .then(({ data }) => setAbonos((data as Movimiento[]) ?? []));
  }, [campoNumero, numero, version]);

  async function guardar() {
    setError(null);
    const { error: err } = await supabase.rpc("registrar_abono", { p_tipo: tipo, p_numero: numero, p_valor: Number(valor), p_metodo: metodo, p_nota: nota });
    if (err) setError(err.message);
    else alGuardar();
  }

  async function anular(m: Movimiento) {
    const motivo = window.prompt("Motivo de la anulación del abono:");
    if (!motivo) return;
    const { error: err } = await supabase.rpc("anular_abono", { p_id: m.id, p_motivo: motivo });
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={alCerrar}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={titulo} className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-[20px] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-bold">{titulo}</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        <p className="mt-1 text-[14px] text-body">Saldo pendiente: <b className="text-ink">{formatoPesos(saldo)}</b></p>
        {saldo > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-[13px] font-semibold">Valor<input type="number" min={1} max={saldo} value={valor} onChange={(e) => setValor(e.target.value)} className={campo} /></label>
            <label className="text-[13px] font-semibold">
              Método de pago
              <select value={metodo} onChange={(e) => setMetodo(e.target.value)} className={campo}>{METODOS_PAGO.map((m) => <option key={m}>{m}</option>)}</select>
            </label>
            <label className="text-[13px] font-semibold sm:col-span-2">Nota (opcional)<input value={nota} onChange={(e) => setNota(e.target.value)} className={campo} /></label>
          </div>
        )}
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        {saldo > 0 && <Boton className="mt-4" onClick={guardar} disabled={!(Number(valor) > 0)}>Abonar</Boton>}
        <h3 className="mt-6 text-[15px] font-bold">Lista de abonos</h3>
        {abonos.length === 0 ? (
          <p className="mt-2 text-[14px] text-body">Todavía no hay abonos.</p>
        ) : (
          <ul className="mt-2 divide-y divide-black/5 text-[14px]">
            {abonos.map((m) => (
              <li key={m.id} className={cn("flex items-center justify-between gap-3 py-2", m.anulado && "text-body line-through")}>
                <span>{fechaHora(m.fecha)} · {m.metodo}{m.nota && ` · ${m.nota}`}</span>
                <span className="flex items-center gap-2">
                  <b>{formatoPesos(m.valor)}</b>
                  {esAdmin && !m.anulado && (
                    <button type="button" onClick={() => anular(m)} aria-label="Anular este abono" title="Anular este abono" className="cursor-pointer text-plum no-underline">
                      <Ban className="size-4" />
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function CuentasPorCobrarPanel({ esAdmin }: { esAdmin: boolean }) {
  const [filas, setFilas] = useState<PorCobrar[]>([]);
  const [buscar, setBuscar] = useState("");
  const [version, setVersion] = useState(0);
  const [abonando, setAbonando] = useState<PorCobrar | null>(null);
  const [incluirNuevos, setIncluirNuevos] = useState(false);

  useEffect(() => {
    supabase
      .from("cuentas_por_cobrar")
      .select("*")
      .order("numero", { ascending: false })
      .then(({ data }) => setFilas((data as PorCobrar[]) ?? []));
  }, [version]);

  const lista = useMemo(
    () =>
      filas.filter(
        (f) =>
          f.total - f.abonado > 0 &&
          (incluirNuevos || f.estado !== "nuevo") &&
          (!buscar.trim() || `${f.numero} ${f.cliente_nombre} ${f.cliente_telefono}`.toLowerCase().includes(buscar.trim().toLowerCase())),
      ),
    [filas, buscar, incluirNuevos],
  );
  const total = lista.reduce((s, f) => s + f.total - f.abonado, 0);

  return (
    <div>
      <Encabezado titulo="Cuentas por cobrar" subtitulo={`Lo que los clientes le deben a la tienda: ${formatoPesos(total)}`} />
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" checked={incluirNuevos} onChange={(e) => setIncluirNuevos(e.target.checked)} className="size-4 accent-teal" />
            Incluir pedidos nuevos (sin confirmar)
          </label>
          <label className="ml-auto flex w-full items-center gap-2 rounded-[12px] border-2 border-black/10 px-3 sm:w-[280px]">
            <Search className="size-4 text-body" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar cliente" aria-label="Buscar cliente" className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none" />
          </label>
        </div>
        <div className="mt-4">
          <Tabla
            vacio="Nadie le debe a la tienda"
            columnas={[{ titulo: "Item" }, { titulo: "Pedido" }, { titulo: "Cliente", className: "min-w-[160px]" }, { titulo: "Fecha" }, { titulo: "Días" }, { titulo: "Estado" }, { titulo: "Total" }, { titulo: "Abonado" }, { titulo: "Saldo" }, { titulo: "Acción" }]}
          >
            {lista.map((f, i) => {
              const saldo = f.total - f.abonado;
              const e = estados.find((x) => x.id === f.estado);
              return (
                <tr key={f.numero}>
                  <td className="text-center">{i + 1}</td>
                  <td className="text-center font-semibold text-plum">#{String(f.numero).padStart(4, "0")}</td>
                  <td>{f.cliente_nombre}<span className="block text-[12px] text-body">{f.cliente_telefono}</span></td>
                  <td className="text-center">{fechaCorta(f.fecha)}</td>
                  <td className="text-center"><Edad dias={diasDesde(f.fecha)} /></td>
                  <td className="text-center"><span className={cn("rounded-full px-2 py-0.5 text-[12px] font-semibold", e?.color)}>{e?.nombre}</span></td>
                  <td className="text-right">{formatoPesos(f.total)}</td>
                  <td className="text-right">{formatoPesos(f.abonado)}</td>
                  <td className="text-right font-bold">{formatoPesos(saldo)}</td>
                  <td>
                    <span className="flex justify-center gap-2">
                      <Boton className="px-3 py-1.5 text-[13px]" onClick={() => setAbonando(f)}>Abonar</Boton>
                      <a
                        href={enlaceWhatsAppCliente(f.cliente_telefono, `Hola ${f.cliente_nombre.split(" ")[0]}, te escribimos de Envases De La Torre. Tu pedido #${String(f.numero).padStart(4, "0")} tiene un saldo pendiente de ${formatoPesos(saldo)}.`)}
                        target="_blank"
                        rel="noopener"
                        aria-label={`Recordar el pago a ${f.cliente_nombre} por WhatsApp`}
                        className="flex size-8 items-center justify-center rounded-full bg-[#25d366] text-white"
                      >
                        <WhatsAppIcon className="size-4" />
                      </a>
                    </span>
                  </td>
                </tr>
              );
            })}
          </Tabla>
        </div>
      </Tarjeta>
      {abonando && (
        <Abonar
          titulo={`Cobro del pedido #${String(abonando.numero).padStart(4, "0")}`}
          tipo="cobro_pedido"
          numero={abonando.numero}
          campoNumero="pedido_numero"
          saldo={abonando.total - abonando.abonado}
          esAdmin={esAdmin}
          alCerrar={() => setAbonando(null)}
          alGuardar={() => {
            setAbonando(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

export function CuentasPorPagarPanel() {
  const [filas, setFilas] = useState<PorPagar[]>([]);
  const [buscar, setBuscar] = useState("");
  const [version, setVersion] = useState(0);
  const [abonando, setAbonando] = useState<PorPagar | null>(null);

  useEffect(() => {
    supabase
      .from("cuentas_por_pagar")
      .select("*")
      .order("fecha", { ascending: true })
      .then(({ data }) => setFilas((data as PorPagar[]) ?? []));
  }, [version]);

  const lista = filas.filter(
    (f) => f.total - f.abonado > 0 && (!buscar.trim() || `${f.tercero} ${f.documento} ${f.concepto}`.toLowerCase().includes(buscar.trim().toLowerCase())),
  );
  const total = lista.reduce((s, f) => s + f.total - f.abonado, 0);

  return (
    <div>
      <Encabezado titulo="Cuentas por pagar" subtitulo={`Lo que la tienda le debe a sus proveedores: ${formatoPesos(total)}`} />
      <Tarjeta className="p-4 sm:p-5">
        <label className="ml-auto flex w-full items-center gap-2 rounded-[12px] border-2 border-black/10 px-3 sm:w-[300px]">
          <Search className="size-4 text-body" />
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar por proveedor o NIT" aria-label="Buscar proveedor" className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none" />
        </label>
        <div className="mt-4">
          <Tabla
            vacio="La tienda no le debe a nadie"
            columnas={[{ titulo: "Item" }, { titulo: "Documento" }, { titulo: "Proveedor", className: "min-w-[160px]" }, { titulo: "Fecha" }, { titulo: "Vence" }, { titulo: "Días" }, { titulo: "Total" }, { titulo: "Abonado" }, { titulo: "Saldo" }, { titulo: "Acción" }]}
          >
            {lista.map((f, i) => {
              const vencida = f.vence && f.vence < hoyBogota();
              return (
                <tr key={`${f.origen}-${f.numero}`}>
                  <td className="text-center">{i + 1}</td>
                  <td>{f.origen === "compra" ? "Compra" : "Gasto"} {f.numero}<span className="block text-[12px] text-body">{f.concepto}</span></td>
                  <td>{f.tercero}{f.documento && <span className="block text-[12px] text-body">NIT {f.documento}</span>}</td>
                  <td className="text-center">{fechaCorta(f.fecha)}</td>
                  <td className={cn("text-center", vencida && "font-semibold text-plum")}>{f.vence ? fechaCorta(f.vence) : "—"}</td>
                  <td className="text-center"><Edad dias={diasDesde(f.fecha)} /></td>
                  <td className="text-right">{formatoPesos(f.total)}</td>
                  <td className="text-right">{formatoPesos(f.abonado)}</td>
                  <td className="text-right font-bold">{formatoPesos(f.total - f.abonado)}</td>
                  <td className="text-center"><Boton className="px-3 py-1.5 text-[13px]" onClick={() => setAbonando(f)}>Abonar</Boton></td>
                </tr>
              );
            })}
          </Tabla>
        </div>
      </Tarjeta>
      {abonando && (
        <Abonar
          titulo={`Pago de ${abonando.origen === "compra" ? "la compra" : "el gasto"} No. ${abonando.numero}`}
          tipo={abonando.origen === "compra" ? "pago_compra" : "pago_gasto"}
          numero={abonando.numero}
          campoNumero={abonando.origen === "compra" ? "compra_numero" : "gasto_numero"}
          saldo={abonando.total - abonando.abonado}
          esAdmin
          alCerrar={() => setAbonando(null)}
          alGuardar={() => {
            setAbonando(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

export function FlujoPanel() {
  const [desde, setDesde] = useState(() => hoyBogota().slice(0, 8) + "01");
  const [hasta, setHasta] = useState(hoyBogota());
  const [movs, setMovs] = useState<Movimiento[]>([]);
  const [vista, setVista] = useState<"actividad" | "medio">("actividad");

  useEffect(() => {
    supabase
      .from("movimientos")
      .select("*")
      .eq("anulado", false)
      .gte("fecha", `${desde}T00:00:00-05:00`)
      .lte("fecha", `${hasta}T23:59:59-05:00`)
      .order("fecha")
      .then(({ data }) => setMovs((data as Movimiento[]) ?? []));
  }, [desde, hasta]);

  const entra = (m: Movimiento) => m.tipo === "cobro_pedido";
  const entro = movs.filter(entra).reduce((s, m) => s + m.valor, 0);
  const salio = movs.filter((m) => !entra(m)).reduce((s, m) => s + m.valor, 0);

  const grupos =
    vista === "actividad"
      ? [
          { concepto: "Ventas cobradas y abonos de clientes", entro, salio: 0 },
          { concepto: "Compras de mercancía", entro: 0, salio: movs.filter((m) => m.tipo === "pago_compra").reduce((s, m) => s + m.valor, 0) },
          { concepto: "Gastos", entro: 0, salio: movs.filter((m) => m.tipo === "pago_gasto").reduce((s, m) => s + m.valor, 0) },
        ]
      : [...new Set(movs.map((m) => m.metodo))].map((metodo) => ({
          concepto: metodo,
          entro: movs.filter((m) => m.metodo === metodo && entra(m)).reduce((s, m) => s + m.valor, 0),
          salio: movs.filter((m) => m.metodo === metodo && !entra(m)).reduce((s, m) => s + m.valor, 0),
        }));

  return (
    <div className="max-w-[900px]">
      <Encabezado titulo="Flujo de efectivo" subtitulo="Cuánta plata entró y cuánta salió en el periodo" />
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Fecha inicial"><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={campo} /></Filtro>
          <Filtro etiqueta="Fecha final"><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} /></Filtro>
          <div className="ml-auto flex rounded-[12px] bg-black/5 p-1">
            {(["actividad", "medio"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setVista(v)} className={cn("cursor-pointer rounded-[10px] px-4 py-2 text-[13px] font-semibold", vista === v ? "bg-white shadow-sm" : "text-body")}>
                {v === "actividad" ? "Por actividad" : "Por medio de pago"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { t: "Entró", v: entro, c: "text-leaf" },
            { t: "Salió", v: salio, c: "text-plum" },
            { t: "Quedó (entró menos salió)", v: entro - salio, c: entro - salio >= 0 ? "text-teal" : "text-plum" },
          ].map((x) => (
            <div key={x.t} className="rounded-[16px] bg-[#f6f7f7] p-4">
              <p className="text-[13px] text-body">{x.t}</p>
              <p className={cn("text-[24px] font-bold", x.c)}>{formatoPesos(x.v)}</p>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <Tabla vacio="No hubo movimientos de plata" columnas={[{ titulo: "Item" }, { titulo: vista === "actividad" ? "Actividad" : "Medio de pago", className: "min-w-[220px]" }, { titulo: "Entró" }, { titulo: "Salió" }, { titulo: "Neto" }]}>
            {movs.length === 0
              ? []
              : [
                  ...grupos.map((g, i) => (
                    <tr key={g.concepto}>
                      <td className="text-center">{i + 1}</td>
                      <td>{g.concepto}</td>
                      <td className="text-right text-leaf">{formatoPesos(g.entro)}</td>
                      <td className="text-right text-plum">{formatoPesos(g.salio)}</td>
                      <td className="text-right font-semibold">{formatoPesos(g.entro - g.salio)}</td>
                    </tr>
                  )),
                  <tr key="total" className="bg-mint font-bold">
                    <td />
                    <td>TOTAL DEL PERIODO</td>
                    <td className="text-right">{formatoPesos(entro)}</td>
                    <td className="text-right">{formatoPesos(salio)}</td>
                    <td className="text-right">{formatoPesos(entro - salio)}</td>
                  </tr>,
                ]}
          </Tabla>
        </div>
      </Tarjeta>
    </div>
  );
}
