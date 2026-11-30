import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/sites/envasesdelatorre/site-footer";
import { SiteHeader } from "@/components/sites/envasesdelatorre/site-header";
import { OrderConfirmation } from "@/components/sites/envasesdelatorre/order-confirmation";

export const metadata: Metadata = { title: "Pedido recibido | Envases De La Torre" };

export default function ConfirmadoPage() {
  return (
    <div className="relative bg-white font-[family-name:var(--font-montserrat)] text-ink">
      <SiteHeader />
      <main className="min-h-[60vh] bg-gradient-to-b from-mint/70 to-white">
        <Suspense fallback={<p className="py-24 text-center text-body">Cargando tu pedido…</p>}>
          <OrderConfirmation />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
