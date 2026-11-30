"use client";

import Image from "next/image";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ajustarCantidad, useCarrito } from "@/lib/carrito";
import { urlFoto } from "@/lib/supabase";
import { formatoPesos, type Producto } from "@/lib/tienda";
import { CategoryIcon } from "./category-icon";

export function ProductCard({ producto: p, categoria, tono }: { producto: Producto; categoria?: string; tono: "plum" | "teal" }) {
  const { agregar } = useCarrito();
  const [cantidad, setCantidad] = useState(p.cantidad_minima);
  const [agregado, setAgregado] = useState(false);
  const foto = urlFoto(p.imagen);
  const sinExistencias = p.agotado || p.existencias === 0;

  const cambiar = (n: number) => setCantidad(ajustarCantidad(n, p.cantidad_minima, p.multiplo));

  return (
    <li className="flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(42,42,42,0.07)]">
      <div
        className={cn(
          "relative flex aspect-[4/3] items-center justify-center",
          tono === "plum" ? "bg-gradient-to-br from-plum-soft to-white text-plum" : "bg-gradient-to-br from-mint to-white text-teal",
        )}
      >
        {foto ? (
          <Image src={foto} alt={p.nombre} fill unoptimized sizes="(max-width: 1024px) 50vw, 280px" className="object-cover" />
        ) : (
          <CategoryIcon categoria={p.categoria_id} className="size-14 opacity-70 sm:size-20" strokeWidth={1.2} />
        )}
        {sinExistencias && (
          <span className="absolute top-3 left-3 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-white">Agotado</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        {categoria && <p className="text-[11px] font-semibold tracking-wide text-teal-light uppercase sm:text-[12px]">{categoria}</p>}
        <h3 className="mt-1 text-[15px] leading-snug font-bold text-ink sm:text-[17px]">{p.nombre}</h3>
        {p.referencia && <p className="mt-1 text-[12px] text-body">Ref. {p.referencia}</p>}
        {p.descripcion && <p className="mt-1 text-[13px] text-body sm:text-[14px]">{p.descripcion}</p>}
        <div className="mt-auto pt-3">
          <p className="text-[16px] font-bold text-plum sm:text-[18px]">
            {p.precio !== null ? (
              <>
                {formatoPesos(p.precio)} <span className="text-[12px] font-medium text-body">c/u</span>
              </>
            ) : (
              "Consultar precio"
            )}
          </p>
          {(p.cantidad_minima > 1 || p.multiplo > 1) && (
            <p className="mt-1 text-[12px] text-body">
              {p.multiplo > 1 ? `Se vende de a ${p.multiplo} und.` : `Mínimo ${p.cantidad_minima} und.`}
            </p>
          )}
        </div>

        {sinExistencias ? (
          <p className="mt-3 rounded-full bg-black/5 py-[10px] text-center text-[13px] font-semibold text-body">No disponible por ahora</p>
        ) : (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="flex h-10 items-center justify-between rounded-full border-2 border-mint sm:w-[118px] sm:shrink-0">
              <button
                type="button"
                aria-label="Menos"
                onClick={() => cambiar(cantidad - p.multiplo)}
                disabled={cantidad <= p.cantidad_minima}
                className="flex size-9 cursor-pointer items-center justify-center text-teal disabled:opacity-30"
              >
                <Minus className="size-4" />
              </button>
              <input
                type="number"
                inputMode="numeric"
                aria-label={`Cantidad de ${p.nombre}`}
                value={cantidad}
                min={p.cantidad_minima}
                step={p.multiplo}
                onChange={(e) => setCantidad(Number(e.target.value) || p.cantidad_minima)}
                onBlur={() => cambiar(cantidad)}
                className="w-10 bg-transparent text-center text-[14px] font-semibold text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label="Más"
                onClick={() => cambiar(cantidad + p.multiplo)}
                className="flex size-9 cursor-pointer items-center justify-center text-teal"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                agregar(p, cantidad);
                setAgregado(true);
                window.setTimeout(() => setAgregado(false), 1500);
              }}
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-teal text-[13px] font-semibold text-white transition-colors hover:bg-teal-dark sm:text-[14px]"
            >
              {agregado ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
              {agregado ? "Agregado" : "Agregar"}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
