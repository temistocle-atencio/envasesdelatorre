import type { Metadata } from "next";
import { AdminApp } from "@/components/sites/envasesdelatorre/admin/admin-app";

export const metadata: Metadata = {
  title: "Panel | Envases De La Torre",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#f6f7f7] font-[family-name:var(--font-montserrat)] text-ink">
      <AdminApp />
    </div>
  );
}
