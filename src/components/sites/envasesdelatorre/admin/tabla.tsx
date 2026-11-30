"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tabla con el estilo del panel: encabezado gris, líneas entre celdas y desplazamiento horizontal en celular. */
export function Tabla({
  columnas,
  children,
  vacio,
  anchoMinimo = "min-w-[720px]",
}: {
  columnas: { titulo: string; className?: string }[];
  children: React.ReactNode;
  vacio?: string;
  anchoMinimo?: string;
}) {
  const sinFilas = !children || (Array.isArray(children) && children.length === 0);
  return (
    <div className="overflow-x-auto rounded-[14px] border border-black/10 bg-white">
      <table className={cn("w-full border-collapse text-[14px]", anchoMinimo)}>
        <thead>
          <tr className="bg-[#eef0f2] text-ink">
            {columnas.map((c) => (
              <th key={c.titulo} className={cn("border-r border-black/10 px-3 py-3 text-center text-[13px] font-bold last:border-r-0", c.className)}>
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-r [&_td]:border-t [&_td]:border-black/10 [&_td]:px-3 [&_td]:py-2.5 [&_td:last-child]:border-r-0 [&_tr:nth-child(even)]:bg-black/[0.015]">
          {sinFilas ? (
            <tr>
              <td colSpan={columnas.length} className="py-12 text-center text-body">
                {vacio ?? "No hay registros"}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Paginacion({
  pagina,
  total,
  porPagina,
  etiqueta,
  alCambiar,
}: {
  pagina: number;
  total: number;
  porPagina: number;
  etiqueta: string;
  alCambiar: (p: number) => void;
}) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const numeros = Array.from({ length: paginas }, (_, i) => i + 1).filter((n) => n === 1 || n === paginas || Math.abs(n - pagina) <= 1);
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[14px]">
      <p className="text-ink">
        Páginas: {paginas} <span className="mx-2 text-body">·</span> {total} {etiqueta}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Página anterior"
          disabled={pagina <= 1}
          onClick={() => alCambiar(pagina - 1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-[8px] hover:bg-mint disabled:opacity-30"
        >
          <ChevronLeft className="size-4" />
        </button>
        {numeros.map((n, i) => (
          <span key={n} className="flex items-center">
            {i > 0 && n - numeros[i - 1] > 1 && <span className="px-1 text-body">…</span>}
            <button
              type="button"
              onClick={() => alCambiar(n)}
              aria-current={n === pagina}
              className={cn("size-9 cursor-pointer rounded-[8px] font-semibold", n === pagina ? "bg-teal text-white" : "hover:bg-mint")}
            >
              {n}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label="Página siguiente"
          disabled={pagina >= paginas}
          onClick={() => alCambiar(pagina + 1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-[8px] hover:bg-mint disabled:opacity-30"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Botón de la barra con el ícono abajo y el texto arriba (como "Importar productos" y "Actualizar"). */
export function BotonBarra({ texto, Icono, onClick, as = "button" }: { texto: string; Icono: React.ComponentType<{ className?: string }>; onClick?: () => void; as?: "button" | "span" }) {
  const contenido = (
    <>
      <span className="max-w-[90px] text-center text-[12px] leading-tight text-body">{texto}</span>
      <Icono className="size-6 text-teal" />
    </>
  );
  const clase = "flex cursor-pointer flex-col items-center gap-1 rounded-[12px] px-2 py-1 hover:bg-mint";
  return as === "span" ? (
    <span className={clase}>{contenido}</span>
  ) : (
    <button type="button" onClick={onClick} className={clase}>
      {contenido}
    </button>
  );
}

export function Encabezado({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[26px] font-bold">{titulo}</h1>
        {subtitulo && <p className="text-[14px] text-body">{subtitulo}</p>}
      </div>
      {children}
    </div>
  );
}

export function Filtro({ etiqueta, children, className }: { etiqueta: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block text-[13px] font-bold text-ink", className)}>
      {etiqueta}
      {children}
    </label>
  );
}

export function EstadoTexto({ activo, si = "Activo", no = "Inactivo" }: { activo: boolean; si?: string; no?: string }) {
  return <span className={cn("font-semibold", activo ? "text-leaf" : "text-plum")}>{activo ? si : no}</span>;
}

export const hoyBogota = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

export const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: iso.length <= 10 ? "UTC" : "America/Bogota" }).format(new Date(iso));

export const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "short", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(iso));

/** Descarga una lista como CSV que Excel abre bien (separador ; y tildes). */
export function descargarCSV(nombre: string, filas: (string | number | null | undefined)[][]) {
  const texto = filas
    .map((f) => f.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");
  const blob = new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** Lee un CSV (separado por ; o ,) y devuelve objetos con los encabezados en minúscula. */
export function leerCSV(texto: string) {
  const lineas = texto.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lineas.length < 2) return [];
  const sep = (lineas[0].match(/;/g)?.length ?? 0) >= (lineas[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const partir = (linea: string) => {
    const celdas: string[] = [];
    let actual = "";
    let comillas = false;
    for (let i = 0; i < linea.length; i++) {
      const c = linea[i];
      if (c === '"') {
        if (comillas && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else comillas = !comillas;
      } else if (c === sep && !comillas) {
        celdas.push(actual.trim());
        actual = "";
      } else actual += c;
    }
    celdas.push(actual.trim());
    return celdas;
  };
  const normalizar = (t: string) =>
    t
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
  const encabezados = partir(lineas[0]).map(normalizar);
  return lineas.slice(1).map((l) => Object.fromEntries(partir(l).map((v, i) => [encabezados[i], v])));
}

/** "$ 12.500" o "12500" → 12500 */
export const aNumero = (v: string | undefined) => {
  const n = Number(String(v ?? "").replace(/[^\d-]/g, ""));
  return String(v ?? "").trim() === "" || !Number.isFinite(n) ? null : n;
};
