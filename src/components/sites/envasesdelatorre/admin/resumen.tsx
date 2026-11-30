"use client";

import { AlertTriangle, ClipboardList, PackageX, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { estados, formatoPesos, type EstadoPedido } from "@/lib/tienda";
import { Tarjeta } from "./ui";

type PedidoMes = { numero: number; cliente_nombre: string; total: number; estado: EstadoPedido; creado_en: string };
type ItemMes = { nombre: string; cantidad: number; subtotal: number | null; pedidos: { estado: EstadoPedido } | null };

type Datos = {
  pedidosMes: PedidoMes[];
  items: ItemMes[];
  agotados: string[];
};

const inicioDeMes = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
};

export function ResumenPanel({ irA }: { irA: (seccion: "pedidos" | "productos") => void }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const desde = inicioDeMes();
    Promise.all([
      supabase.from("pedidos").select("numero, cliente_nombre, total, estado, creado_en").gte("creado_en", desde).order("creado_en", { ascending: false }),
      supabase.from("pedido_items").select("nombre, cantidad, subtotal, pedidos!inner(estado, creado_en)").gte("pedidos.creado_en", desde),
      supabase.from("productos").select("nombre").eq("agotado", true).eq("activo", true),
    ]).then(([p, i, a]) => {
      setDatos({
        pedidosMes: (p.data as PedidoMes[]) ?? [],
        items: (i.data as unknown as ItemMes[]) ?? [],
        agotados: (a.data ?? []).map((x) => x.nombre as string),
      });
    });
  }, [version]);

  useEffect(() => {
    const canal = supabase
      .channel("resumen")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, () => setVersion((v) => v + 1))
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  if (!datos) return <p className="text-body">Cargando resumen…</p>;

  const validos = datos.pedidosMes.filter((p) => p.estado !== "cancelado");
  const ventas = validos.reduce((s, p) => s + p.total, 0);
  const nuevos = datos.pedidosMes.filter((p) => p.estado === "nuevo").length;
  const hoy = new Date().toDateString();
  const deHoy = datos.pedidosMes.filter((p) => new Date(p.creado_en).toDateString() === hoy).length;

  const porProducto = new Map<string, { cantidad: number; total: number }>();
  for (const i of datos.items) {
    if (i.pedidos?.estado === "cancelado") continue;
    const actual = porProducto.get(i.nombre) ?? { cantidad: 0, total: 0 };
    porProducto.set(i.nombre, { cantidad: actual.cantidad + i.cantidad, total: actual.total + (i.subtotal ?? 0) });
  }
  const top = [...porProducto.entries()].sort((a, b) => b[1].cantidad - a[1].cantidad).slice(0, 5);
  const maxCantidad = top[0]?.[1].cantidad ?? 1;
  const mes = new Intl.DateTimeFormat("es-CO", { month: "long" }).format(new Date());

  const tarjetas = [
    { titulo: "Pedidos nuevos", valor: String(nuevos), nota: nuevos ? "Por atender" : "Al día", Icono: AlertTriangle, color: "bg-plum-soft text-plum", accion: () => irA("pedidos") },
    { titulo: `Ventas de ${mes}`, valor: formatoPesos(ventas), nota: `${validos.length} ${validos.length === 1 ? "pedido" : "pedidos"}`, Icono: TrendingUp, color: "bg-mint text-teal" },
    { titulo: "Pedidos de hoy", valor: String(deHoy), nota: "Desde las 12:00 a.m.", Icono: ClipboardList, color: "bg-mint text-teal", accion: () => irA("pedidos") },
    { titulo: "Productos agotados", valor: String(datos.agotados.length), nota: datos.agotados.slice(0, 2).join(", ") || "Ninguno", Icono: PackageX, color: "bg-plum-soft text-plum", accion: () => irA("productos") },
  ];

  return (
    <div>
      <h1 className="text-[26px] font-bold">Resumen</h1>
      <p className="text-[14px] text-body">Así va la tienda este mes. Se actualiza solo cuando llegan pedidos.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tarjetas.map((t) => (
          <button
            key={t.titulo}
            type="button"
            onClick={t.accion}
            disabled={!t.accion}
            className="cursor-pointer rounded-[20px] bg-white p-5 text-left shadow-[0_4px_16px_rgba(42,42,42,0.06)] transition-shadow enabled:hover:shadow-[0_8px_24px_rgba(42,42,42,0.1)] disabled:cursor-default"
          >
            <span className={`flex size-10 items-center justify-center rounded-full ${t.color}`}>
              <t.Icono className="size-5" />
            </span>
            <p className="mt-3 text-[13px] text-body">{t.titulo}</p>
            <p className="mt-0.5 text-[24px] font-bold text-ink">{t.valor}</p>
            <p className="truncate text-[12px] text-body">{t.nota}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <h2 className="text-[16px] font-bold">Lo más pedido este mes</h2>
          {top.length === 0 ? (
            <p className="mt-4 text-[14px] text-body">Todavía no hay pedidos este mes.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {top.map(([nombre, v]) => (
                <li key={nombre}>
                  <div className="flex justify-between gap-3 text-[14px]">
                    <span className="font-semibold">{nombre}</span>
                    <span className="text-body">{v.cantidad} und.</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-mint">
                    <div className="h-2 rounded-full bg-teal" style={{ width: `${Math.max(6, (v.cantidad / maxCantidad) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
        <Tarjeta>
          <h2 className="text-[16px] font-bold">Últimos pedidos</h2>
          {datos.pedidosMes.length === 0 ? (
            <p className="mt-4 text-[14px] text-body">Cuando un cliente haga un pedido aparecerá aquí al instante.</p>
          ) : (
            <ul className="mt-3 divide-y divide-black/5">
              {datos.pedidosMes.slice(0, 6).map((p) => {
                const e = estados.find((x) => x.id === p.estado);
                return (
                  <li key={p.numero} className="flex items-center gap-3 py-2.5 text-[14px]">
                    <span className="w-[52px] font-bold text-plum">#{String(p.numero).padStart(4, "0")}</span>
                    <span className="min-w-0 flex-1 truncate">{p.cliente_nombre}</span>
                    <span className="font-semibold">{formatoPesos(p.total)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${e?.color}`}>{e?.nombre}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  );
}
