"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ASSET, brand, categories, nav, tiendaHref } from "./data";

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}

function Logo({ mobile }: { mobile?: boolean }) {
  return (
    <a href="#inicio" aria-label={`${brand.name}, inicio`} className="shrink-0">
      <Image
        src={`${ASSET}/${brand.logo}`}
        alt={brand.name}
        width={brand.logoW}
        height={brand.logoH}
        priority
        unoptimized
        className={mobile ? "h-[48px] w-auto" : "h-[68px] w-auto"}
      />
    </a>
  );
}

export function SiteHeader() {
  const [catsOpen, setCatsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCats, setMobileCats] = useState(false);
  const catsRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCatsOpen(false);
        setMobileOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (catsRef.current && !catsRef.current.contains(e.target as Node)) setCatsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-[0_1px_8px_rgba(0,0,0,0.1)]">
      {/* Escritorio */}
      <div className="mx-auto hidden h-[87px] max-w-[1222px] items-center justify-between px-[15px] min-[1025px]:flex">
        <Logo />
        <div className="flex items-center">
          <nav aria-label="Principal">
            <ul className="flex items-center gap-[30px] text-[16px] leading-[22.4px] font-bold text-[#188436]">
              <li ref={catsRef} className="static">
                <button
                  type="button"
                  aria-expanded={catsOpen}
                  onClick={() => setCatsOpen((o) => !o)}
                  className="flex cursor-pointer items-center gap-[4px] hover:opacity-80"
                >
                  Categorías
                  <svg viewBox="0 0 10 6" aria-hidden="true" className={cn("h-[6px] w-[10px] transition-transform", catsOpen && "rotate-180")} fill="none" stroke="currentColor" strokeWidth={1.3}>
                    <path d="M1 1l4 4 4-4" />
                  </svg>
                </button>
                <div
                  className={cn(
                    "absolute top-full left-0 w-full bg-white shadow-[0_0_3px_rgba(0,0,0,0.15)] transition-[opacity,visibility,transform] duration-200",
                    catsOpen ? "visible translate-y-0 opacity-100" : "invisible translate-y-[8px] opacity-0",
                  )}
                >
                  <ul className="mx-auto flex max-w-[1222px] justify-center gap-[30px] px-[15px] py-[8px]">
                    {categories.map((c) => (
                      <li key={c.label}>
                        <a
                          href={c.href}
                          target="_blank"
                          rel="noopener"
                          className="flex h-[208px] w-[145px] flex-col items-center justify-center gap-[24px] rounded-[24px] bg-white text-center text-[18px] leading-[21.6px] font-bold text-[#1a1a1a] transition-colors hover:text-[#188436]"
                        >
                          <Image src={`${ASSET}/${c.icon}`} alt="" width={c.w} height={c.h} unoptimized />
                          <span>{c.label}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
              {nav.map((n) => (
                <li key={n.label}>
                  <a href={n.href} className="hover:opacity-80">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <a
            href={tiendaHref}
            target="_blank"
            rel="noopener"
            className="ml-[35px] flex h-[42px] w-[175px] items-center justify-center gap-[6px] rounded-[5px] bg-[#088038] text-[16px] leading-[19.2px] font-semibold text-white transition-colors hover:bg-[#066a2e]"
          >
            <Image src={`${ASSET}/icono-carrito.svg`} alt="" width={28} height={28} unoptimized />
            Tienda online
          </a>
        </div>
      </div>

      {/* Móvil y tableta */}
      <div className="flex h-[69px] items-center justify-between px-[15px] min-[1025px]:hidden">
        <button
          type="button"
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
          className="flex h-[23px] w-[31px] cursor-pointer items-center justify-center text-[#188436]"
        >
          {mobileOpen ? (
            <CloseIcon className="size-[24px] [stroke-width:2.6]" />
          ) : (
            <Image src={`${ASSET}/bars-nav.svg`} alt="" width={20} height={23} unoptimized className="h-[23px] w-[20px]" />
          )}
        </button>
        <Logo mobile />
        <a
          href={tiendaHref}
          target="_blank"
          rel="noopener"
          aria-label="Tienda online"
          className="flex size-[38px] items-center justify-center rounded-[5px] bg-[#088038]"
        >
          <Image src={`${ASSET}/icono-carrito.svg`} alt="" width={22} height={22} unoptimized />
        </a>
      </div>
      <div
        className={cn(
          "absolute top-full left-0 w-full bg-white px-[20px] pt-[20px] pb-[60px] shadow-[0_8px_8px_rgba(0,0,0,0.06)] min-[1025px]:hidden",
          mobileOpen ? "block" : "hidden",
        )}
      >
        <ul className="flex flex-col text-[18px] leading-[46px] font-bold text-[#188436]">
          <li>
            <button type="button" aria-expanded={mobileCats} onClick={() => setMobileCats((o) => !o)} className="cursor-pointer">
              Categorías
            </button>
            {mobileCats && (
              <ul className="pb-[6px] pl-[16px] text-[16px] leading-[36px] font-semibold text-[#1a1a1a]">
                {categories.map((c) => (
                  <li key={c.label}>
                    <a href={c.href} target="_blank" rel="noopener">
                      {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
          {nav.map((n) => (
            <li key={n.label}>
              <a href={n.href} onClick={() => setMobileOpen(false)}>
                {n.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={tiendaHref}
          target="_blank"
          rel="noopener"
          className="mt-[20px] flex h-[39px] w-full items-center justify-center gap-[8px] rounded-[5px] bg-[#088038] text-[16px] font-semibold text-white"
        >
          <Image src={`${ASSET}/icono-carrito.svg`} alt="" width={16} height={16} unoptimized />
          Tienda online
        </a>
      </div>
    </header>
  );
}
