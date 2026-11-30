"use client";

import { useAjustes } from "@/lib/tienda";

export function DemoBanner() {
  const ajustes = useAjustes();
  if (ajustes.modo_demo !== "true") return null;
  return (
    <div className="bg-ink px-4 py-2 text-center text-[12px] font-medium text-white sm:text-[13px]">
      Versión de demostración: los productos y precios son de ejemplo.
    </div>
  );
}
