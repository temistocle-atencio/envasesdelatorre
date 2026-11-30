import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { CarritoProvider } from "@/lib/carrito";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const sitio = process.env.NEXT_PUBLIC_SITE_URL || "https://temistocle-atencio.github.io";

export const metadata: Metadata = {
  metadataBase: new URL(sitio),
  title: "Envases De La Torre: tienda de envases en Riohacha",
  description:
    "Tienda de envases en Riohacha: envases para perfumería, cosméticos y más. Calle 7 # 9 - 03.",
  openGraph: {
    title: "Envases De La Torre",
    description: "Encuentra el envase ideal para tu producto. Haz tu pedido en línea en Riohacha.",
    locale: "es_CO",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${montserrat.variable} h-full antialiased motion-safe:scroll-smooth`}>
      <body className="flex min-h-full flex-col">
        <CarritoProvider>{children}</CarritoProvider>
      </body>
    </html>
  );
}
