import type { NextConfig } from "next";

// STATIC_EXPORT=true genera archivos estáticos en la carpeta "out" (GitHub Pages o hosting compartido).
const isStatic = process.env.STATIC_EXPORT === "true";
// Subcarpeta donde vive la página, por ejemplo "/envasesdelatorre" en GitHub Pages.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: isStatic ? "export" : "standalone",
  basePath,
  trailingSlash: true,
  images: { unoptimized: isStatic },
};

export default nextConfig;
