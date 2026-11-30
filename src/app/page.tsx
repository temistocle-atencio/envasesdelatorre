import { FloatingWidgets } from "@/components/sites/envasesdelatorre/floating-widgets";
import { About, HowToBuy, Visit } from "@/components/sites/envasesdelatorre/info-sections";
import { Shop } from "@/components/sites/envasesdelatorre/shop";
import { SiteFooter } from "@/components/sites/envasesdelatorre/site-footer";
import { SiteHeader } from "@/components/sites/envasesdelatorre/site-header";

export default function Home() {
  return (
    <div className="relative bg-white font-[family-name:var(--font-montserrat)] text-ink">
      <SiteHeader />
      <main className="overflow-x-clip">
        <Shop />
        <HowToBuy />
        <About />
        <Visit />
      </main>
      <SiteFooter />
      <FloatingWidgets />
    </div>
  );
}
