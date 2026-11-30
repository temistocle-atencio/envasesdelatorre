import type { Metadata } from "next";
import { SiteFooter } from "@/components/sites/envasesdelatorre/site-footer";
import { SiteHeader } from "@/components/sites/envasesdelatorre/site-header";
import { Checkout } from "@/components/sites/envasesdelatorre/checkout";

export const metadata: Metadata = { title: "Finalizar pedido | Envases De La Torre" };

export default function PedidoPage() {
  return (
    <div className="relative bg-white font-[family-name:var(--font-montserrat)] text-ink">
      <SiteHeader />
      <main className="min-h-[60vh] bg-gradient-to-b from-plum-soft/60 to-white">
        <Checkout />
      </main>
      <SiteFooter />
    </div>
  );
}
