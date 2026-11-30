"use client";

import Image from "next/image";
import { Check, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ajustarCantidad, useCarrito } from "@/lib/carrito";
import { urlFoto } from "@/lib/supabase";
import { formatoPesos, type Producto } from "@/lib/tienda";
import { CategoryIcon } from "./category-icon";

function Precio({ p, grande }: { p: Producto; grande?: boolean }) {
  return (
    <p className={cn("font-bold text-plum", grande ? "text-[26px]" : "text-[16px] sm:text-[18px]")}>
      {p.precio !== null ? (
        <>
          {formatoPesos(p.precio)} <span className="text-[12px] font-medium text-body">c/u</span>
        </>
      ) : (
        "Consultar precio"
      )}
    </p>
  );
}

function Presentacion({ p }: { p: Producto }) {
  if (p.cantidad_minima <= 1 && p.multiplo <= 1) return null;
  return (
    <p className="mt-1 text-[12px] text-body">{p.multiplo > 1 ? `Se vende de a ${p.multiplo} und.` : `Mínimo ${p.cantidad_minima} und.`}</p>
  );
}

function Foto({ p, tono, sizes, iconClass }: { p: Producto; tono: "plum" | "teal"; sizes: string; iconClass: string }) {
  const foto = urlFoto(p.imagen, p.imagen_url);
  return (
    <div
      className={cn(
        "relative flex items-center justify-center",
        tono === "plum" ? "bg-gradient-to-br from-plum-soft to-white text-plum" : "bg-gradient-to-br from-mint to-white text-teal",
      )}
    >
      {foto ? (
        <Image src={foto} alt={p.nombre} fill unoptimized sizes={sizes} className="object-cover" />
      ) : (
        <CategoryIcon categoria={p.categoria_id} className={iconClass} strokeWidth={1.2} />
      )}
      {(p.agotado || p.existencias === 0) && (
        <span className="absolute top-3 left-3 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-white">Agotado</span>
      )}
    </div>
  );
}

/** Selector de cantidad + botón Agregar. */
function AgregarAlCarrito({ p, grande, alAgregar }: { p: Producto; grande?: boolean; alAgregar?: () => void }) {
  const { agregar } = useCarrito();
  const [cantidad, setCantidad] = useState(p.cantidad_minima);
  const [agregado, setAgregado] = useState(false);
  const cambiar = (n: number) => setCantidad(ajustarCantidad(n, p.cantidad_minima, p.multiplo));

  if (p.agotado || p.existencias === 0) {
    return <p className="mt-3 rounded-full bg-black/5 py-[10px] text-center text-[13px] font-semibold text-body">No disponible por ahora</p>;
  }

  return (
    <div className={cn("mt-3 flex flex-col gap-2", grande ? "sm:flex-row" : "sm:flex-row")}>
      <div className={cn("flex items-center justify-between rounded-full border-2 border-mint", grande ? "h-12 sm:w-[150px]" : "h-10 sm:w-[118px]", "sm:shrink-0")}>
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
          className="w-12 bg-transparent text-center text-[14px] font-semibold text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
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
          alAgregar?.();
        }}
        className={cn(
          "inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-teal font-semibold text-white transition-colors hover:bg-teal-dark",
          grande ? "h-12 text-[15px]" : "h-10 text-[13px] sm:text-[14px]",
        )}
      >
        {agregado ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
        {agregado ? "Agregado" : grande ? "Agregar al carrito" : "Agregar"}
      </button>
    </div>
  );
}

function FichaProducto({ p, categoria, tono, alCerrar }: { p: Producto; categoria?: string; tono: "plum" | "teal"; alCerrar: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [alCerrar]);

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/40 sm:items-center sm:p-6" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={p.nombre}
        onClick={(e) => e.stopPropagation()}
        className="relative grid max-h-[92vh] w-full max-w-[860px] overflow-y-auto rounded-t-[28px] bg-white sm:grid-cols-2 sm:rounded-[28px]"
      >
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar"
          className="absolute top-3 right-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow hover:bg-mint"
        >
          <X className="size-5" />
        </button>
        <div className="aspect-square sm:aspect-auto sm:min-h-[420px] [&>div]:h-full">
          <Foto p={p} tono={tono} sizes="(max-width: 640px) 100vw, 430px" iconClass="size-28" />
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          {categoria && <p className="text-[12px] font-semibold tracking-wide text-teal-light uppercase">{categoria}</p>}
          <h2 className="mt-1 text-[24px] leading-tight font-bold text-ink">{p.nombre}</h2>
          {p.referencia && <p className="mt-1 text-[13px] text-body">Ref. {p.referencia}</p>}
          {p.descripcion && <p className="mt-4 text-[15px] leading-relaxed text-body">{p.descripcion}</p>}
          <div className="mt-5">
            <Precio p={p} grande />
            <Presentacion p={p} />
            {p.existencias !== null && p.existencias > 0 && <p className="mt-1 text-[12px] text-leaf">{p.existencias} disponibles</p>}
          </div>
          <div className="mt-auto pt-6">
            <AgregarAlCarrito p={p} grande alAgregar={alCerrar} />
            {p.precio === null && (
              <p className="mt-3 text-[12px] text-body">Puedes agregarlo al pedido: te confirmamos el precio por WhatsApp.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductCard({ producto: p, categoria, tono }: { producto: Producto; categoria?: string; tono: "plum" | "teal" }) {
  const [abierta, setAbierta] = useState(false);
  const cerrar = useCallback(() => setAbierta(false), []);

  return (
    <li className="flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(42,42,42,0.07)]">
      <button type="button" onClick={() => setAbierta(true)} aria-label={`Ver detalles de ${p.nombre}`} className="block cursor-pointer">
        <div className="aspect-[4/3] [&>div]:h-full">
          <Foto p={p} tono={tono} sizes="(max-width: 1024px) 50vw, 280px" iconClass="size-14 opacity-70 sm:size-20" />
        </div>
      </button>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        {categoria && <p className="text-[11px] font-semibold tracking-wide text-teal-light uppercase sm:text-[12px]">{categoria}</p>}
        <h3 className="mt-1 text-[15px] leading-snug font-bold text-ink sm:text-[17px]">
          <button type="button" onClick={() => setAbierta(true)} className="cursor-pointer text-left hover:text-plum">
            {p.nombre}
          </button>
        </h3>
        {p.descripcion && <p className="mt-1 line-clamp-2 text-[13px] text-body sm:text-[14px]">{p.descripcion}</p>}
        <div className="mt-auto pt-3">
          <Precio p={p} />
          <Presentacion p={p} />
        </div>
        <AgregarAlCarrito p={p} />
      </div>
      {abierta && <FichaProducto p={p} categoria={categoria} tono={tono} alCerrar={cerrar} />}
    </li>
  );
}
