"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { enlaceWhatsApp, useAjustes } from "@/lib/tienda";
import { WhatsAppIcon } from "./whatsapp-icon";

export function FloatingWidgets() {
  const [showTop, setShowTop] = useState(false);
  const whatsappHref = enlaceWhatsApp(useAjustes());

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-center gap-3 sm:right-6 sm:bottom-6">
      <button
        type="button"
        aria-label="Volver arriba"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={cn(
          "flex size-11 cursor-pointer items-center justify-center rounded-full bg-white text-teal shadow-[0_4px_14px_rgba(0,0,0,0.15)] transition-opacity",
          showTop ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <ArrowUp className="size-5" aria-hidden="true" />
      </button>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener"
        aria-label="Escribir por WhatsApp"
        className="flex size-[60px] items-center justify-center rounded-full bg-[#25d366] shadow-[0_6px_18px_rgba(37,211,102,0.4)] transition-transform hover:scale-105"
      >
        <WhatsAppIcon className="size-9 text-white" />
      </a>
    </div>
  );
}
