"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShoppingBag, Store, Truck } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useCarrito } from "@/lib/carrito";
import { supabase } from "@/lib/supabase";
import { formatoPesos, useAjustes } from "@/lib/tienda";
import { address } from "./data";

const campo =
  "mt-1 w-full rounded-[14px] border-2 border-black/10 bg-white px-4 py-3 text-[15px] text-ink outline-none transition-colors focus:border-teal";

export function Checkout() {
  const { items, total, hayPreciosPendientes, vaciar } = useCarrito();
  const ajustes = useAjustes();
  const router = useRouter();
  const [entrega, setEntrega] = useState<"recoger" | "domicilio">("recoger");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const domicilios = ajustes.domicilios !== "false";

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const cliente = {
      nombre: String(f.get("nombre") || ""),
      telefono: String(f.get("telefono") || ""),
      correo: String(f.get("correo") || ""),
      entrega,
      direccion: entrega === "domicilio" ? String(f.get("direccion") || "") : "",
      notas: String(f.get("notas") || ""),
      acepta_datos: f.get("acepta_datos") === "on",
    };
    setEnviando(true);
    const { data, error: err } = await supabase.rpc("crear_pedido", {
      cliente,
      items: items.map((i) => ({ producto_id: i.producto_id, cantidad: i.cantidad })),
    });
    setEnviando(false);
    if (err || !data?.[0]) {
      setError(err?.message || "No pudimos enviar el pedido. Intenta de nuevo.");
      return;
    }
    vaciar();
    router.push(`/pedido/confirmado/?codigo=${data[0].codigo}`);
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-center px-5 py-24 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-plum-soft text-plum">
          <ShoppingBag className="size-9" />
        </span>
        <h1 className="mt-5 text-[26px] font-bold">Tu carrito está vacío</h1>
        <p className="mt-2 text-body">Agrega envases desde el catálogo para hacer tu pedido.</p>
        <Link href="/#productos" className="mt-6 rounded-full bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark">
          Ver productos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1100px] gap-8 px-5 py-12 lg:grid-cols-[1.4fr_1fr] lg:py-16">
      <form onSubmit={enviar} className="rounded-[24px] bg-white p-6 shadow-[0_8px_28px_rgba(42,42,42,0.07)] sm:p-8">
        <h1 className="text-[26px] font-bold sm:text-[30px]">Finalizar pedido</h1>
        <p className="mt-1 text-[15px] text-body">Déjanos tus datos y te confirmamos el pedido por WhatsApp.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-[14px] font-semibold sm:col-span-2">
            Nombre completo *
            <input name="nombre" required minLength={2} autoComplete="name" className={campo} />
          </label>
          <label className="text-[14px] font-semibold">
            Celular (WhatsApp) *
            <input name="telefono" required type="tel" inputMode="tel" autoComplete="tel" placeholder="300 123 4567" className={campo} />
          </label>
          <label className="text-[14px] font-semibold">
            Correo (opcional)
            <input name="correo" type="email" autoComplete="email" className={campo} />
          </label>
        </div>

        <fieldset className="mt-6">
          <legend className="text-[14px] font-semibold">¿Cómo quieres recibirlo?</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {[
              { id: "recoger" as const, titulo: "Recoger en la tienda", texto: address, Icono: Store },
              ...(domicilios ? [{ id: "domicilio" as const, titulo: "Domicilio en Riohacha", texto: "Te confirmamos el valor del envío", Icono: Truck }] : []),
            ].map((o) => (
              <label
                key={o.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-[16px] border-2 p-4 transition-colors",
                  entrega === o.id ? "border-teal bg-mint" : "border-black/10 hover:border-teal/50",
                )}
              >
                <input type="radio" name="entrega" value={o.id} checked={entrega === o.id} onChange={() => setEntrega(o.id)} className="sr-only" />
                <o.Icono className="mt-0.5 size-5 shrink-0 text-teal" />
                <span>
                  <span className="block text-[15px] font-semibold">{o.titulo}</span>
                  <span className="block text-[13px] text-body">{o.texto}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {entrega === "domicilio" && (
          <label className="mt-4 block text-[14px] font-semibold">
            Dirección de entrega *
            <input name="direccion" required minLength={5} autoComplete="street-address" placeholder="Barrio, calle y número" className={campo} />
            {ajustes.mensaje_domicilio && <span className="mt-1 block text-[12px] font-normal text-body">{ajustes.mensaje_domicilio}</span>}
          </label>
        )}

        <label className="mt-4 block text-[14px] font-semibold">
          Notas (opcional)
          <textarea name="notas" rows={3} placeholder="Colores, medidas, a qué hora pasas a recoger…" className={campo} />
        </label>

        <label className="mt-5 flex items-start gap-3 text-[13px] leading-snug text-body">
          <input type="checkbox" name="acepta_datos" required className="mt-0.5 size-4 shrink-0 accent-teal" />
          <span>
            Autorizo a Envases De La Torre a tratar mis datos personales para gestionar mi pedido, según su{" "}
            <Link href="/privacidad/" target="_blank" className="font-semibold text-teal underline">
              política de tratamiento de datos
            </Link>
            .
          </span>
        </label>

        {error && (
          <p role="alert" className="mt-4 rounded-[14px] bg-plum-soft px-4 py-3 text-[14px] font-semibold text-plum">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-plum py-4 text-[16px] font-semibold text-white transition-colors hover:bg-plum-dark disabled:opacity-60"
        >
          {enviando && <Loader2 className="size-5 animate-spin" />}
          {enviando ? "Enviando pedido…" : "Enviar pedido"}
        </button>
        <p className="mt-3 text-center text-[12px] text-body">No cobramos nada en línea. El pago se acuerda al confirmar el pedido.</p>
      </form>

      <aside className="h-fit rounded-[24px] bg-white p-6 shadow-[0_8px_28px_rgba(42,42,42,0.07)] lg:sticky lg:top-28">
        <h2 className="text-[19px] font-bold">Resumen</h2>
        <ul className="mt-4 divide-y divide-black/5">
          {items.map((i) => (
            <li key={i.producto_id} className="flex justify-between gap-4 py-3 text-[14px]">
              <span>
                <span className="font-semibold">{i.nombre}</span>
                <span className="block text-body">
                  {i.cantidad} und. {i.precio !== null ? `× ${formatoPesos(i.precio)}` : "· precio a confirmar"}
                </span>
              </span>
              <span className="shrink-0 font-semibold">{i.precio !== null ? formatoPesos(i.precio * i.cantidad) : "—"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-baseline justify-between border-t border-black/10 pt-4">
          <span className="text-body">Total</span>
          <span className="text-[22px] font-bold">{formatoPesos(total)}</span>
        </div>
        {hayPreciosPendientes && <p className="mt-2 text-[12px] text-body">Hay productos con precio por confirmar; te lo decimos por WhatsApp.</p>}
        <Link href="/#productos" className="mt-4 block text-center text-[14px] font-semibold text-teal hover:underline">
          Seguir comprando
        </Link>
      </aside>
    </div>
  );
}
