"use client";

import { RefreshCw, Store, Trash2, Truck, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { enlaceWhatsAppCliente, estados, formatoPesos, type EstadoPedido } from "@/lib/tienda";
import { WhatsAppIcon } from "../whatsapp-icon";
import { Abonar } from "./cuentas";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type Pedido = {
  numero: number;
  codigo: string;
  cliente_nombre: string;
  cliente_telefono: string;
  cliente_correo: string;
  entrega: "recoger" | "domicilio";
  direccion: string;
  notas: string;
  estado: EstadoPedido;
  total: number;
  tiene_precios_pendientes: boolean;
  nota_interna: string;
  creado_en: string;
  canal: "web" | "local";
};

type Item = { id: number; nombre: string; referencia: string; precio_unitario: number | null; cantidad: number; subtotal: number | null };

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(iso));

const numeroPedido = (n: number) => `#${String(n).padStart(4, "0")}`;

function Etiqueta({ estado }: { estado: EstadoPedido }) {
  const e = estados.find((x) => x.id === estado);
  return <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap", e?.color)}>{e?.nombre ?? estado}</span>;
}

function mensajeCliente(p: Pedido, items: Item[]) {
  const nombre = p.cliente_nombre.split(" ")[0];
  const lista = items.map((i) => `• ${i.cantidad} x ${i.nombre}`).join("\n");
  const saludo = `Hola ${nombre}, te escribimos de Envases De La Torre por tu pedido ${numeroPedido(p.numero)}.`;
  switch (p.estado) {
    case "listo":
      return `${saludo}\n\nTu pedido ya está listo para recoger en la tienda. ¡Te esperamos!`;
    case "enviado":
      return `${saludo}\n\nTu pedido ya va en camino a ${p.direccion}.`;
    case "confirmado":
      return `${saludo}\n\nTu pedido quedó confirmado:\n${lista}\n\nTotal: ${formatoPesos(p.total)}`;
    default:
      return `${saludo}\n\nRecibimos tu pedido:\n${lista}\n\n¿Tienes alguna duda sobre el pedido?`;
  }
}

export function PedidosPanel({ esAdmin }: { esAdmin: boolean }) {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [filtro, setFiltro] = useState<EstadoPedido | "activos" | "todos">("activos");
  const [seleccionado, setSeleccionado] = useState<Pedido | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let consulta = supabase.from("pedidos").select("*").order("creado_en", { ascending: false }).limit(200);
    if (filtro === "activos") consulta = consulta.in("estado", ["nuevo", "confirmado", "listo", "enviado"]);
    else if (filtro !== "todos") consulta = consulta.eq("estado", filtro);
    consulta.then(({ data, error: err }) => {
      if (err) setError(err.message);
      else setPedidos((data as Pedido[]) ?? []);
    });
  }, [filtro, version]);

  // Pedidos nuevos o cambiados aparecen solos.
  useEffect(() => {
    const canal = supabase
      .channel("pedidos-panel")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, () => recargar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [recargar]);

  const nuevos = pedidos.filter((p) => p.estado === "nuevo").length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold">Pedidos</h1>
          <p className="text-[14px] text-body">{nuevos > 0 ? `${nuevos} pedido(s) nuevo(s) por atender` : "Al día"}</p>
        </div>
        <Boton variante="suave" onClick={recargar}>
          <RefreshCw className="size-4" />
          Actualizar
        </Boton>
      </div>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
        {[{ id: "activos", nombre: "En curso" }, ...estados, { id: "todos", nombre: "Todos" }].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltro(f.id as typeof filtro)}
            className={cn(
              "shrink-0 cursor-pointer rounded-full px-4 py-2 text-[13px] font-semibold",
              filtro === f.id ? "bg-teal text-white" : "bg-white text-ink hover:bg-mint",
            )}
          >
            {f.nombre}
          </button>
        ))}
      </div>

      {error && <Aviso>{error}</Aviso>}

      {pedidos.length === 0 ? (
        <Tarjeta className="mt-4 py-14 text-center text-body">No hay pedidos en esta lista.</Tarjeta>
      ) : (
        <ul className="mt-4 space-y-3">
          {pedidos.map((p) => (
            <li key={p.numero}>
              <button
                type="button"
                onClick={() => setSeleccionado(p)}
                className="flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-white p-4 text-left shadow-[0_2px_10px_rgba(42,42,42,0.05)] hover:ring-2 hover:ring-teal/30"
              >
                <span className="w-[60px] text-[15px] font-bold text-plum">{numeroPedido(p.numero)}</span>
                <span className="min-w-[140px] flex-1">
                  <span className="block font-semibold">{p.cliente_nombre}</span>
                  <span className="block text-[13px] text-body">{fecha(p.creado_en)}</span>
                </span>
                <span className="flex items-center gap-1 text-[13px] text-body">
                  {p.entrega === "domicilio" ? <Truck className="size-4" /> : <Store className="size-4" />}
                  {p.canal === "local" ? "Mostrador" : p.entrega === "domicilio" ? "Domicilio" : "Recoge"}
                </span>
                <span className="w-[110px] text-right font-semibold">
                  {formatoPesos(p.total)}
                  {p.tiene_precios_pendientes && <span className="block text-[11px] font-normal text-body">+ por confirmar</span>}
                </span>
                <Etiqueta estado={p.estado} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {seleccionado && (
        <DetallePedido
          pedido={seleccionado}
          esAdmin={esAdmin}
          alCerrar={() => setSeleccionado(null)}
          alCambiar={(p) => {
            setSeleccionado(p);
            recargar();
          }}
        />
      )}
    </div>
  );
}

function DetallePedido({
  pedido,
  esAdmin,
  alCerrar,
  alCambiar,
}: {
  pedido: Pedido;
  esAdmin: boolean;
  alCerrar: () => void;
  alCambiar: (p: Pedido | null) => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [nota, setNota] = useState(pedido.nota_interna);
  const [error, setError] = useState<string | null>(null);
  const [cobrado, setCobrado] = useState(0);
  const [cobrando, setCobrando] = useState(false);
  const [versionCobro, setVersionCobro] = useState(0);

  useEffect(() => {
    supabase
      .from("movimientos")
      .select("valor")
      .eq("pedido_numero", pedido.numero)
      .eq("anulado", false)
      .then(({ data }) => setCobrado((data ?? []).reduce((s, m) => s + (m.valor as number), 0)));
  }, [pedido.numero, versionCobro]);

  useEffect(() => {
    supabase
      .from("pedido_items")
      .select("id, nombre, referencia, precio_unitario, cantidad, subtotal")
      .eq("pedido_numero", pedido.numero)
      .order("id")
      .then(({ data }) => setItems((data as Item[]) ?? []));
  }, [pedido.numero]);

  async function guardar(cambios: Partial<Pedido>) {
    setError(null);
    const { data, error: err } = await supabase.from("pedidos").update(cambios).eq("numero", pedido.numero).select().single();
    if (err) setError(err.message);
    else alCambiar(data as Pedido);
  }

  async function borrar() {
    if (!window.confirm(`¿Borrar el pedido ${numeroPedido(pedido.numero)}? No se puede deshacer.`)) return;
    const { error: err } = await supabase.from("pedidos").delete().eq("numero", pedido.numero);
    if (err) setError(err.message);
    else {
      alCambiar(null);
      alCerrar();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={alCerrar}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Pedido ${numeroPedido(pedido.numero)}`}
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-[520px] overflow-y-auto bg-white p-6"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[24px] font-bold">Pedido {numeroPedido(pedido.numero)}</h2>
            <p className="text-[13px] text-body">{fecha(pedido.creado_en)}</p>
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-mint">
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-5 rounded-[16px] bg-mint p-4 text-[14px]">
          <p className="text-[16px] font-bold">{pedido.cliente_nombre}</p>
          <p>Celular: {pedido.cliente_telefono}</p>
          {pedido.cliente_correo && <p>Correo: {pedido.cliente_correo}</p>}
          <p className="mt-1">{pedido.entrega === "domicilio" ? `Domicilio: ${pedido.direccion}` : "Recoge en la tienda"}</p>
          {pedido.notas && <p className="mt-1 italic">“{pedido.notas}”</p>}
          <a
            href={enlaceWhatsAppCliente(pedido.cliente_telefono, mensajeCliente(pedido, items))}
            target="_blank"
            rel="noopener"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#25d366] px-4 py-2 font-semibold text-white hover:brightness-95"
          >
            <WhatsAppIcon className="size-4" />
            Escribirle por WhatsApp
          </a>
        </div>

        <h3 className="mt-6 text-[15px] font-bold">Productos</h3>
        <ul className="mt-2 divide-y divide-black/5 text-[14px]">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-2.5">
              <span>
                <span className="font-semibold">{i.nombre}</span>
                {i.referencia && <span className="text-body"> · Ref. {i.referencia}</span>}
                <span className="block text-body">
                  {i.cantidad} und. {i.precio_unitario !== null ? `× ${formatoPesos(i.precio_unitario)}` : "· precio a confirmar"}
                </span>
              </span>
              <span className="font-semibold">{i.subtotal !== null ? formatoPesos(i.subtotal) : "—"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex justify-between border-t border-black/10 pt-3 text-[16px] font-bold">
          <span>Total</span>
          <span>{formatoPesos(pedido.total)}</span>
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#f6f7f7] p-4 text-[14px]">
          <span>
            Cobrado: <b>{formatoPesos(cobrado)}</b> de {formatoPesos(pedido.total)}
            {pedido.total > 0 && cobrado >= pedido.total && <b className="ml-2 text-leaf">Pagado</b>}
          </span>
          {pedido.estado !== "cancelado" && pedido.total - cobrado > 0 && (
            <Boton className="px-3 py-1.5 text-[13px]" onClick={() => setCobrando(true)}>
              Registrar pago
            </Boton>
          )}
        </div>
        {cobrando && (
          <Abonar
            titulo={`Cobro del pedido ${numeroPedido(pedido.numero)}`}
            tipo="cobro_pedido"
            numero={pedido.numero}
            campoNumero="pedido_numero"
            saldo={pedido.total - cobrado}
            esAdmin={esAdmin}
            alCerrar={() => setCobrando(false)}
            alGuardar={() => {
              setCobrando(false);
              setVersionCobro((v) => v + 1);
            }}
          />
        )}

        <h3 className="mt-6 text-[15px] font-bold">Estado</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {estados.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => guardar({ estado: e.id })}
              className={cn(
                "cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-semibold",
                pedido.estado === e.id ? e.color : "bg-black/5 hover:bg-black/10",
              )}
            >
              {e.nombre}
            </button>
          ))}
        </div>

        <label className="mt-6 block text-[14px] font-semibold">
          Nota interna (solo la ve el personal)
          <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={3} className={campo} />
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <Boton onClick={() => guardar({ nota_interna: nota })} disabled={nota === pedido.nota_interna}>
            Guardar nota
          </Boton>
          {esAdmin && (
            <Boton variante="peligro" onClick={borrar}>
              <Trash2 className="size-4" />
              Borrar pedido
            </Boton>
          )}
        </div>
        {error && (
          <div className="mt-4">
            <Aviso>{error}</Aviso>
          </div>
        )}
      </aside>
    </div>
  );
}
