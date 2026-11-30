"use client";

import Image from "next/image";
import { MapPin } from "lucide-react";
import { enlaceWhatsApp, useAjustes, useCatalogo } from "@/lib/tienda";
import { ASSET, address, brand, mapsHref, nav, social } from "./data";
import { WhatsAppIcon } from "./whatsapp-icon";

export function SiteFooter() {
  const { categorias } = useCatalogo();
  const whatsappHref = enlaceWhatsApp(useAjustes());
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return (
    <footer id="contacto" className="scroll-mt-20 bg-teal-dark text-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <span className="inline-block rounded-[18px] bg-white px-5 py-3">
            <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[64px] w-auto" />
          </span>
          <p className="mt-5 max-w-[300px] text-[14px] leading-relaxed text-white/80">
            Tienda de envases para perfumería, cosméticos y más, en Riohacha.
          </p>
          <ul className="mt-5 flex gap-3">
            {social.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener"
                  aria-label={s.label}
                  className="flex size-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
                >
                  <Image src={`${ASSET}/${s.icon}`} alt="" width={22} height={22} unoptimized />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="Secciones">
          <p className="text-[15px] font-bold text-mint">La tienda</p>
          <ul className="mt-4 space-y-3 text-[14px] text-white/85">
            <li>
              <a href={`${base}/privacidad/`} className="hover:text-white hover:underline">
                Política de datos
              </a>
            </li>
            <li>
              <a href={`${base}/admin/`} className="hover:text-white hover:underline">
                Acceso del personal
              </a>
            </li>
            {nav.map((n) => (
              <li key={n.href}>
                <a href={`${base}/${n.href}`} className="hover:text-white hover:underline">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="text-[15px] font-bold text-mint">Categorías</p>
          <ul className="mt-4 space-y-3 text-[14px] text-white/85">
            {categorias.map((c) => (
              <li key={c.id}>{c.nombre}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[15px] font-bold text-mint">Contacto</p>
          <ul className="mt-4 space-y-4 text-[14px] text-white/85">
            <li>
              <a href={whatsappHref} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-white hover:underline">
                <WhatsAppIcon className="size-4 shrink-0" />
                Escríbenos por WhatsApp
              </a>
            </li>
            <li>
              <a href={mapsHref} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-white hover:underline">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {address}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1200px] px-5 py-6 text-center text-[13px] text-white/60">
          © {new Date().getFullYear()} {brand.name}. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
