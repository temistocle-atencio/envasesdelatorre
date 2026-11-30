"use client";

import Image from "next/image";
import { useState } from "react";
import { ASSET, whatsappHref, type Product } from "./data";

const btn =
  "flex h-[42px] items-center justify-center rounded-[8px] bg-[#088038] px-[12px] text-[13px] leading-[18px] font-bold text-white uppercase transition-colors hover:bg-[#066a2e]";

export function ProductCard({ product: p }: { product: Product }) {
  const [qty, setQty] = useState(p.qty?.min ?? 1);
  const clamp = (n: number) => (p.qty ? Math.min(p.qty.max, Math.max(p.qty.min, n)) : n);

  return (
    <article className="flex h-[473px] flex-col rounded-[16px] bg-[#f8f8f8] p-[16px] shadow-[0_3px_6px_rgba(0,0,0,0.16)]">
      <a href={whatsappHref} target="_blank" rel="noopener" className="relative block h-[200px] overflow-hidden rounded-[8px]">
        <Image
          src={`${ASSET}/${p.image}`}
          alt={p.name}
          fill
          sizes="(max-width: 767px) 319px, 371px"
          className="object-cover transition-transform duration-500 hover:scale-105"
        />
        {p.soldOut && (
          <span className="absolute top-[7px] left-[7px] flex h-[40px] w-[50px] items-center justify-center rounded-[35px] bg-white text-center text-[10px] leading-[12px] font-semibold text-[#242424] uppercase md:h-[50px] md:text-[12px] md:leading-[14.4px]">
            Sold
            <br />
            out
          </span>
        )}
      </a>
      <h3 className="mt-[11px] text-[18px] leading-[19.8px] font-bold text-[#333]">
        <a href={whatsappHref} target="_blank" rel="noopener" className="hover:text-[#188436]">
          {p.name}
        </a>
      </h3>
      <p className="mt-[13px] text-[14px] leading-[19.6px] whitespace-pre text-[#1a1a1a]">{p.ref}</p>
      <p className="mt-[14px] text-[24px] leading-[30px] font-bold text-[#1a1a1a]">${p.price}</p>
      <p className="mt-[1px] text-[16px] leading-[22.4px] font-bold text-[#1a1a1a]">{p.units}</p>
      <div className="mt-[12px] flex gap-[10px]">
        {p.qty ? (
          <>
            <div className="flex h-[42px] w-1/2 items-center rounded-[8px] border-2 border-[rgba(26,26,26,0.125)] bg-[#f8f8f8]">
              <button
                type="button"
                aria-label="Reducir cantidad"
                onClick={() => setQty((q) => clamp(q - p.qty!.step))}
                className="h-full w-[25px] shrink-0 cursor-pointer text-[20px] font-bold text-[#188436]"
              >
                -
              </button>
              <input
                type="number"
                aria-label={`${p.name} cantidad`}
                min={p.qty.min}
                max={p.qty.max}
                step={p.qty.step}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value) || p.qty!.min)}
                onBlur={() => setQty((q) => clamp(Math.round(q / p.qty!.step) * p.qty!.step))}
                className="h-[25px] min-w-0 flex-1 border-x border-[rgba(26,26,26,0.12)] bg-transparent text-center text-[14px] text-[#777] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label="Aumentar cantidad"
                onClick={() => setQty((q) => clamp(q + p.qty!.step))}
                className="h-full w-[25px] shrink-0 cursor-pointer text-[20px] font-bold text-[#188436]"
              >
                +
              </button>
            </div>
            <a href={whatsappHref} target="_blank" rel="noopener" className={`${btn} w-1/2`} aria-label={`Pedir ${qty} unidades de “${p.name}” por WhatsApp`}>
              Añadir al carrito
            </a>
          </>
        ) : (
          <a href={whatsappHref} target="_blank" rel="noopener" className={`${btn} w-1/2`} aria-label={`Lee más sobre “${p.name}”`}>
            Leer más
          </a>
        )}
      </div>
      <a
        href={whatsappHref} target="_blank" rel="noopener"
        className="mt-[12px] flex h-[44px] items-center justify-center text-[14px] leading-[19.6px] font-semibold text-[#188436] hover:underline"
      >
        Ver detalles del producto
      </a>
    </article>
  );
}
