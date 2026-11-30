import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { AdminApp } from "@/components/sites/envasesdelatorre/admin/admin-app";

// Las mismas fuentes del programa de escritorio: Poppins para títulos e Inter para textos.
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Panel | Envases De La Torre",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className={`${poppins.variable} ${inter.variable} panel min-h-screen bg-p-fondo font-[family-name:var(--font-inter)] text-[14px] text-p-oscuro`}>
      <AdminApp />
    </div>
  );
}
