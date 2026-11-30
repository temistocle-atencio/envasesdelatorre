"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { enlaceWhatsApp, estados, formatoPesos, useAjustes, type EstadoPedido } from "@/lib/tienda";
import { address } from "./data";
import { WhatsAppIcon } from "./whatsapp-icon";

type PedidoPublico = {
  numero: number;
  estado: EstadoPedido;
  cliente_nombre: string;
  entrega: "recoger" | "domicilio";
  direccion: string;
  notas: string;
  total: number;
  tiene_precios_pendientes: boolean;
  items: { nombre: string; referencia: string; precio_unitario: number | null; cantidad: number; subtotal: number | null }[];
};

function mensajePedido(p: PedidoPublico) {
  const lineas = p.items.map(
    (i) => `• ${i.cantidad} x ${i.nombre}${i.precio_unitario !== null ? ` (${formatoPesos(i.precio_unitario)} c/u)` : " (precio a confirmar)"}`,
  );
  return [
    `Hola, acabo de hacer el pedido #${p.numero} en la página de Envases De La Torre.`,
    "",
    ...lineas,
    "",
    `Total: ${formatoPesos(p.total)}${p.tiene_precios_pendientes ? " + productos por confirmar" : ""}`,
    `Entrega: ${p.entrega === "domicilio" ? `domicilio a ${p.direccion}` : "recojo en la tienda"}`,
    `A nombre de: ${p.cliente_nombre}`,
  ].join("\n");
}

export function OrderConfirmation() {
  const codigo = useSearchParams().get("codigo");
  const ajustes = useAjustes();
  const [pedido, setPedido] = useState<PedidoPublico | null>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "no-encontrado">(codigo ? "cargando" : "no-encontrado");

  useEffect(() => {
    if (!codigo) return;
    supabase.rpc("ver_pedido", { p_codigo: codigo }).then(({ data, error }) => {
      if (error || !data) {
        setEstado("no-encontrado");
        return;
      }
      setPedido(data as PedidoPublico);
      setEstado("listo");
    });
  }, [codigo]);

  if (estado === "cargando") return <p className="py-24 text-center text-body">Cargando tu pedido…</p>;
  if (estado === "no-encontrado" || !pedido) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="text-[26px] font-bold">No encontramos ese pedido</h1>
        <p className="mt-2 text-body">Revisa el enlace o escríbenos por WhatsApp.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-teal px-6 py-3 font-semibold text-white">
          Volver a la tienda
        </Link>
      </div>
    );
  }

  const nombreEstado = estados.find((e) => e.id === pedido.estado)?.nombre ?? pedido.estado;

  return (
    <div className="mx-auto max-w-[640px] px-5 py-12 lg:py-16">
      <div className="rounded-[24px] bg-white p-6 text-center shadow-[0_8px_28px_rgba(42,42,42,0.07)] sm:p-10">
        <CircleCheck className="mx-auto size-16 text-leaf" strokeWidth={1.6} />
        <h1 className="mt-4 text-[26px] font-bold sm:text-[30px]">¡Pedido recibido!</h1>
        <p className="mt-2 text-[16px] text-body">
          Gracias, {pedido.cliente_nombre.split(" ")[0]}. Tu número de pedido es{" "}
          <b className="text-plum">#{String(pedido.numero).padStart(4, "0")}</b>.
        </p>
        <p className="mt-1 text-[14px] text-body">
          Estado: <b className="text-ink">{nombreEstado}</b>
        </p>

        <a
          href={enlaceWhatsApp(ajustes, mensajePedido(pedido))}
          target="_blank"
          rel="noopener"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25d366] px-7 py-4 text-[16px] font-semibold text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)] hover:brightness-95"
        >
          <WhatsAppIcon className="size-5" />
          Enviar mi pedido por WhatsApp
        </a>
        <p className="mt-2 text-[13px] text-body">Así te atendemos más rápido. Nosotros también te escribiremos para confirmar.</p>

        <ul className="mt-8 divide-y divide-black/5 text-left">
          {pedido.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-4 py-3 text-[14px]">
              <span>
                <span className="font-semibold">{i.nombre}</span>
                <span className="block text-body">
                  {i.cantidad} und. {i.precio_unitario !== null ? `× ${formatoPesos(i.precio_unitario)}` : "· precio a confirmar"}
                </span>
              </span>
              <span className="shrink-0 font-semibold">{i.subtotal !== null ? formatoPesos(i.subtotal) : "—"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-baseline justify-between border-t border-black/10 pt-4 text-left">
          <span className="text-body">Total</span>
          <span className="text-[22px] font-bold">{formatoPesos(pedido.total)}</span>
        </div>
        <p className="mt-4 text-left text-[14px] text-body">
          {pedido.entrega === "domicilio" ? `Entrega a domicilio: ${pedido.direccion}` : `Recoges en la tienda: ${address}`}
        </p>
        <p className="mt-4 text-left text-[12px] text-body">Guarda esta página: con este enlace puedes ver el estado de tu pedido.</p>
        <Link href="/" className="mt-6 inline-block text-[14px] font-semibold text-teal hover:underline">
          Volver a la tienda
        </Link>
      </div>
    </div>
  );
}
