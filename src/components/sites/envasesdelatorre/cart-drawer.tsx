"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useCarrito } from "@/lib/carrito";
import { urlFoto } from "@/lib/supabase";
import { formatoPesos } from "@/lib/tienda";
import { CategoryIcon } from "./category-icon";

export function CartButton({ className }: { className?: string }) {
  const { unidades, items, setAbierto } = useCarrito();
  return (
    <button
      type="button"
      onClick={() => setAbierto(true)}
      aria-label={`Abrir carrito, ${items.length} productos`}
      className={cn("relative flex size-11 cursor-pointer items-center justify-center rounded-full text-teal hover:bg-mint", className)}
    >
      <ShoppingBag className="size-6" />
      {unidades > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-plum px-1 text-[11px] font-bold text-white">
          {items.length}
        </span>
      )}
    </button>
  );
}

export function CartDrawer() {
  const { items, total, hayPreciosPendientes, abierto, setAbierto, cambiarCantidad, quitar } = useCarrito();

  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [abierto, setAbierto]);

  return (
    <div className={cn("fixed inset-0 z-[60]", abierto ? "visible" : "invisible")} aria-hidden={!abierto}>
      <div
        onClick={() => setAbierto(false)}
        className={cn("absolute inset-0 bg-black/40 transition-opacity", abierto ? "opacity-100" : "opacity-0")}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        className={cn(
          "absolute top-0 right-0 flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl transition-transform duration-300",
          abierto ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
          <h2 className="text-[20px] font-bold text-ink">Tu carrito</h2>
          <button
            type="button"
            onClick={() => setAbierto(false)}
            aria-label="Cerrar carrito"
            className="flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-mint"
          >
            <X className="size-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-plum-soft text-plum">
              <ShoppingBag className="size-9" />
            </span>
            <p className="mt-4 text-[17px] font-semibold text-ink">Tu carrito está vacío</p>
            <p className="mt-1 text-[14px] text-body">Agrega envases desde el catálogo.</p>
            <button
              type="button"
              onClick={() => {
                setAbierto(false);
                document.getElementById("productos")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="mt-6 cursor-pointer rounded-full bg-teal px-6 py-3 text-[14px] font-semibold text-white hover:bg-teal-dark"
            >
              Ver productos
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-black/5 overflow-y-auto px-5">
              {items.map((i) => {
                const foto = urlFoto(i.imagen);
                return (
                  <li key={i.producto_id} className="flex gap-3 py-4">
                    <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-plum-soft text-plum">
                      {foto ? (
                        <Image src={foto} alt="" fill unoptimized sizes="64px" className="object-cover" />
                      ) : (
                        <CategoryIcon categoria={i.categoria_id} className="size-8" strokeWidth={1.4} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-snug font-semibold text-ink">{i.nombre}</p>
                      <p className="mt-0.5 text-[13px] text-body">
                        {i.precio !== null ? `${formatoPesos(i.precio)} c/u` : "Precio a confirmar"}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex h-9 items-center rounded-full border-2 border-mint">
                          <button
                            type="button"
                            aria-label="Menos"
                            disabled={i.cantidad <= i.cantidad_minima}
                            onClick={() => cambiarCantidad(i.producto_id, i.cantidad - i.multiplo)}
                            className="flex size-8 cursor-pointer items-center justify-center text-teal disabled:opacity-30"
                          >
                            <Minus className="size-4" />
                          </button>
                          <span className="w-10 text-center text-[14px] font-semibold">{i.cantidad}</span>
                          <button
                            type="button"
                            aria-label="Más"
                            onClick={() => cambiarCantidad(i.producto_id, i.cantidad + i.multiplo)}
                            className="flex size-8 cursor-pointer items-center justify-center text-teal"
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Quitar ${i.nombre}`}
                          onClick={() => quitar(i.producto_id)}
                          className="flex size-9 cursor-pointer items-center justify-center rounded-full text-body hover:bg-plum-soft hover:text-plum"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-black/5 px-5 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[15px] text-body">Total</span>
                <span className="text-[22px] font-bold text-ink">{formatoPesos(total)}</span>
              </div>
              {hayPreciosPendientes && (
                <p className="mt-1 text-[12px] text-body">Algunos productos no tienen precio publicado: te lo confirmamos por WhatsApp.</p>
              )}
              <Link
                href="/pedido/"
                onClick={() => setAbierto(false)}
                className="mt-4 flex items-center justify-center rounded-full bg-plum py-4 text-[16px] font-semibold text-white transition-colors hover:bg-plum-dark"
              >
                Finalizar pedido
              </Link>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="mt-2 w-full cursor-pointer py-2 text-[14px] font-semibold text-teal hover:underline"
              >
                Seguir comprando
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
