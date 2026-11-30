import { FloatingWidgets } from "@/components/sites/envasesdelatorre/floating-widgets";
import { BestSellers, Featured, Hero, Interest, MostSearched } from "@/components/sites/envasesdelatorre/home-sections";
import { SiteFooter } from "@/components/sites/envasesdelatorre/site-footer";
import { SiteHeader } from "@/components/sites/envasesdelatorre/site-header";

export default function Home() {
  return (
    <div className="envasesdelatorre relative bg-white font-[family-name:var(--font-montserrat)] text-[14px] text-[#777]">
      <SiteHeader />
      <main className="overflow-x-clip">
        <Hero />
        <MostSearched />
        <Featured />
        <BestSellers />
        <Interest />
      </main>
      <SiteFooter />
      <FloatingWidgets />
    </div>
  );
}
