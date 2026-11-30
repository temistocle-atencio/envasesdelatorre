"use client";

import { cn } from "@/lib/utils";
import { campo, etiqueta, Icono, ImagenPanel } from "./ui";

/** Tabla como en el programa de escritorio: encabezado gris en Poppins, líneas finas y filas de 40 px. */
export function Tabla({
  columnas,
  children,
  vacio,
  vacioDetalle,
  anchoMinimo = "min-w-[720px]",
  alto,
}: {
  columnas: { titulo: string; className?: string }[];
  children: React.ReactNode;
  vacio?: string;
  vacioDetalle?: string;
  anchoMinimo?: string;
  /** Alto mínimo del recuadro (como la tabla de productos, que ocupa la pantalla). */
  alto?: string;
}) {
  const sinFilas = !children || (Array.isArray(children) && children.length === 0);
  return (
    <div className={cn("overflow-x-auto border border-p-borde bg-white", sinFilas && "bg-p-fondo", alto)}>
      <table className={cn("w-full border-collapse text-[14px]", anchoMinimo)}>
        <thead>
          <tr className="bg-p-encabezado text-p-oscuro">
            {columnas.map((c) => (
              <th key={c.titulo} className={cn("titulo-p h-[66px] border-r border-p-borde px-2.5 text-center text-[14px] leading-[22px] font-semibold last:border-r-0", c.className)}>
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:h-10 [&_td]:border-r [&_td]:border-b [&_td]:border-p-borde [&_td]:px-2.5 [&_td:last-child]:border-r-0 [&_tr:nth-child(even)]:bg-[#fafbfc] [&_tr:hover]:bg-p-suave/60">
          {sinFilas ? (
            <tr className="!bg-p-fondo hover:!bg-p-fondo">
              <td colSpan={columnas.length} className="!h-auto !border-0 py-24 text-center">
                <span className="mx-auto flex size-[76px] items-center justify-center rounded-full bg-p-suave text-p-primario">
                  <Icono nombre="lupa" tam={30} />
                </span>
                <p className="titulo-p mt-4 text-[18px] font-semibold text-p-profundo">{vacio ?? "No hay registros"}</p>
                {vacioDetalle && <p className="mt-2 text-[14px] text-p-texto">{vacioDetalle}</p>}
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
    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px] text-p-oscuro">
      <p>
        Páginas: {paginas} <span className="mx-3 text-p-texto">·</span> {total} {etiqueta}
      </p>
      {paginas > 1 && (
        <div className="mx-auto flex items-center gap-1">
          <button type="button" aria-label="Página anterior" disabled={pagina <= 1} onClick={() => alCambiar(pagina - 1)} className="h-10 w-9 cursor-pointer text-[18px] text-p-texto disabled:opacity-30">
            «
          </button>
          {numeros.map((n, i) => (
            <span key={n} className="flex items-center">
              {i > 0 && n - numeros[i - 1] > 1 && <span className="px-2 text-p-texto">…</span>}
              <button
                type="button"
                onClick={() => alCambiar(n)}
                aria-current={n === pagina}
                className={cn("h-10 min-w-[44px] cursor-pointer rounded-[3px] px-2 text-[15px]", n === pagina ? "bg-p-primario font-semibold text-white" : "hover:bg-p-suave")}
              >
                {n}
              </button>
            </span>
          ))}
          <button type="button" aria-label="Página siguiente" disabled={pagina >= paginas} onClick={() => alCambiar(pagina + 1)} className="h-10 w-9 cursor-pointer text-[18px] text-p-texto disabled:opacity-30">
            »
          </button>
        </div>
      )}
    </div>
  );
}

/** Botón con el texto arriba y el ícono abajo (como «Importar productos» y «Actualizar»). */
export function BotonBarra({
  texto,
  Icono: IconoComp,
  icono,
  onClick,
  as = "button",
}: {
  texto: string;
  Icono?: React.ComponentType<{ className?: string }>;
  icono?: React.ReactNode;
  onClick?: () => void;
  as?: "button" | "span";
}) {
  const contenido = (
    <>
      <span className="max-w-[96px] text-center text-[13px] leading-[17px] whitespace-pre-line text-p-texto">{texto}</span>
      {icono ?? (IconoComp && <IconoComp className="size-[30px] text-p-primario" />)}
    </>
  );
  const clase = "flex cursor-pointer flex-col items-center justify-end gap-1.5 rounded-[5px] px-3 py-1 hover:bg-p-suave";
  return as === "span" ? (
    <span className={clase}>{contenido}</span>
  ) : (
    <button type="button" onClick={onClick} className={clase}>
      {contenido}
    </button>
  );
}

/** Encabezado de pantalla: a la izquierda «Por página», en el centro el título y a la derecha «Exportar». */
export function Encabezado({
  titulo,
  subtitulo,
  children,
  izquierda,
}: {
  titulo: string;
  subtitulo?: string;
  children?: React.ReactNode;
  izquierda?: React.ReactNode;
}) {
  return (
    <div className="mb-5 grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
      <div className="hidden md:block">{izquierda}</div>
      <div className="text-center">
        <h1 className="titulo-p text-[26px] leading-tight font-bold text-p-oscuro">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-[14px] text-p-texto">{subtitulo}</p>}
      </div>
      <div className="flex justify-center md:justify-end">{children}</div>
    </div>
  );
}

/** «Por página» como en el programa de escritorio. */
export function PorPagina({ valor, alCambiar }: { valor: number; alCambiar: (n: number) => void }) {
  return (
    <label className="block w-[96px] text-[14px] text-p-texto">
      Por página
      <select value={valor} onChange={(e) => alCambiar(Number(e.target.value))} className={cn(campo, "h-[33px] px-2")}>
        {[10, 25, 50, 100].map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  );
}

/** «Exportar» con los botones de Excel y PDF. */
export function Exportar({ alExcel, alPdf }: { alExcel: () => void; alPdf: () => void }) {
  return (
    <div className="text-center text-[14px] text-p-texto">
      <p className="text-left">Exportar</p>
      <div className="mt-1 flex gap-3">
        {[
          { t: "Excel", f: alExcel, img: "archivos/excel.png", ayuda: "Exportar la lista a Excel (CSV)" },
          { t: "PDF", f: alPdf, img: "archivos/pdf.png", ayuda: "Imprimir la lista o guardarla como PDF" },
        ].map((b) => (
          <button key={b.t} type="button" onClick={b.f} title={b.ayuda} className="flex cursor-pointer flex-col items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-[12px] text-p-oscuro hover:bg-p-suave">
            <ImagenPanel ruta={b.img} tam={26} alt="" />
            {b.t}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Filtro({ etiqueta: texto, children, className }: { etiqueta: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn(etiqueta, className)}>
      {texto}
      {children}
    </label>
  );
}

export function EstadoTexto({ activo, si = "Activo", no = "Inactivo" }: { activo: boolean; si?: string; no?: string }) {
  return <span className={cn("titulo-p text-[14px] font-semibold", activo ? "text-p-exito" : "text-p-error")}>{activo ? si : no}</span>;
}

/** Abre una hoja lista para imprimir o guardar como PDF con una tabla. */
export function imprimirTabla(titulo: string, encabezados: string[], filas: (string | number | null | undefined)[][]) {
  const esc = (v: unknown) => String(v ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>body{font-family:Inter,Arial,sans-serif;margin:24px;color:#1f2933}h1{font-family:Poppins,Arial,sans-serif;font-size:20px;margin:0 0 4px}
p{margin:0 0 14px;color:#5b6670;font-size:12px}table{width:100%;border-collapse:collapse;font-size:12px}
th{background:#e9ecf0;text-align:center;font-weight:600}th,td{border:1px solid #d5dae1;padding:6px 8px}tr:nth-child(even) td{background:#fafbfc}</style></head>
<body><h1>${esc(titulo)}</h1><p>Envases De La Torre · ${new Date().toLocaleString("es-CO")}</p><table><thead><tr>${encabezados.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
<tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
<script>window.onload=()=>{window.print()}</script></body></html>`);
  w.document.close();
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
