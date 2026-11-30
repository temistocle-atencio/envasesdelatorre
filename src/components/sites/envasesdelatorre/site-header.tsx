"use client";

import Image from "next/image";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { enlaceWhatsApp, useAjustes } from "@/lib/tienda";
import { ASSET, brand, nav } from "./data";
import { WhatsAppIcon } from "./whatsapp-icon";
import { CartButton, CartDrawer } from "./cart-drawer";
import { DemoBanner } from "./demo-banner";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const whatsappHref = enlaceWhatsApp(useAjustes());

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <DemoBanner />
      <header
        className={cn(
          "sticky top-0 z-50 bg-white/95 backdrop-blur transition-shadow",
          scrolled && "shadow-[0_2px_12px_rgba(42,42,42,0.08)]",
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-5 lg:h-[84px]">
          <a
            href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/#inicio`}
            aria-label={`${brand.name}, inicio`}
            onClick={() => setOpen(false)}
          >
            <Image
              src={`${ASSET}/${brand.logo}`}
              alt={brand.name}
              width={brand.logoW}
              height={brand.logoH}
              priority
              unoptimized
              className="h-[52px] w-auto lg:h-[64px]"
            />
          </a>

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-8 text-[15px] font-semibold text-ink">
              {nav.map((n) => (
                <li key={n.href}>
                  <a
                    href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${n.href}`}
                    className="transition-colors hover:text-plum"
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <CartButton />
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener"
              className="hidden items-center gap-2 rounded-full bg-plum px-5 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-plum-dark sm:flex"
            >
              <WhatsAppIcon className="size-[18px]" />
              Pedir por WhatsApp
            </a>
            <button
              type="button"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full text-teal hover:bg-mint lg:hidden"
            >
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>

        <div
          className={cn(
            "border-t border-black/5 bg-white px-5 pb-6 lg:hidden",
            open ? "block" : "hidden",
          )}
        >
          <ul className="flex flex-col py-2 text-[17px] font-semibold text-ink">
            {nav.map((n) => (
              <li key={n.href}>
                <a
                  href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${n.href}`}
                  onClick={() => setOpen(false)}
                  className="block py-3 hover:text-plum"
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener"
            className="flex items-center justify-center gap-2 rounded-full bg-plum py-3 text-[15px] font-semibold text-white"
          >
            <WhatsAppIcon className="size-[18px]" />
            Pedir por WhatsApp
          </a>
        </div>
      </header>
      <CartDrawer />
    </>
  );
}
