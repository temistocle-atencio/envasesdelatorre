import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Campo de texto del panel: 36 px de alto, borde gris y borde del color principal al escribir. */
export const campo =
  "mt-1 h-9 w-full rounded-[4px] border border-p-control bg-white px-3 text-[14px] text-p-oscuro outline-none transition-colors placeholder:text-[#8a94a3] focus:border-p-primario focus:ring-1 focus:ring-p-primario disabled:bg-p-fondo disabled:text-p-texto";

/** Área de texto con el mismo estilo de los campos. */
export const area =
  "mt-1 w-full rounded-[4px] border border-p-control bg-white px-3 py-2 text-[14px] text-p-oscuro outline-none placeholder:text-[#8a94a3] focus:border-p-primario focus:ring-1 focus:ring-p-primario";

/** Etiqueta de un campo: Poppins seminegrita de 13 px. */
export const etiqueta = "titulo-p block text-[13px] font-semibold text-p-oscuro";

/** Ícono de una tinta (como en el programa de escritorio): se pinta del color del texto. */
export function Icono({ nombre, tam = 20, className }: { nombre: string; tam?: number; className?: string }) {
  const url = `url(${BASE}/sites/envasesdelatorre/panel/iconos/${nombre}.png)`;
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{ width: tam, height: tam, maskImage: url, WebkitMaskImage: url, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" }}
    />
  );
}

/** Imagen a color (Excel, PDF, WhatsApp, medios de pago). */
export function ImagenPanel({ ruta, tam = 26, alt = "" }: { ruta: string; tam?: number; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${BASE}/sites/envasesdelatorre/panel/${ruta}`} alt={alt} width={tam} height={tam} className="object-contain" style={{ width: tam, height: tam }} />;
}

export function Boton({
  variante = "primario",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: "primario" | "acento" | "secundario" | "peligro" | "suave" }) {
  return (
    <button
      {...props}
      className={cn(
        "titulo-p inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[5px] px-4 text-[14px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variante === "primario" && "bg-p-primario text-white hover:bg-p-profundo",
        variante === "acento" && "bg-p-acento text-white hover:bg-p-acento-hover",
        variante === "secundario" && "border-[1.5px] border-p-primario bg-white text-p-primario hover:bg-p-suave",
        variante === "peligro" && "border-[1.5px] border-p-error bg-white text-p-error hover:bg-[#fdecec]",
        variante === "suave" && "border border-p-borde bg-white text-p-oscuro hover:bg-p-fondo",
        className,
      )}
    />
  );
}

/** Recuadro blanco con la sombra suave del programa de escritorio. */
export function Tarjeta({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("rounded-[5px] bg-white p-5 shadow-[0_1px_4px_rgba(16,24,40,0.10)]", className)} />;
}

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={cn(
        "rounded-[5px] border px-4 py-2.5 text-[14px] font-medium",
        tipo === "error" ? "border-[#f3c4c4] bg-[#fdecec] text-[#b03030]" : "border-[#bfe3cd] bg-[#e8f6ee] text-p-exito",
      )}
    >
      {children}
    </p>
  );
}

/** Interruptor (como «¿Precio por margen de utilidad?»). */
export function Interruptor({ activo, alCambiar, texto, id }: { activo: boolean; alCambiar: (v: boolean) => void; texto: string; id?: string }) {
  return (
    <label htmlFor={id} className="titulo-p inline-flex cursor-pointer items-center gap-3 text-[13px] font-semibold text-p-oscuro">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={activo}
        onClick={() => alCambiar(!activo)}
        className={cn("relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors", activo ? "bg-p-primario" : "bg-[#5b6670]")}
      >
        <span className={cn("absolute top-[3px] size-4 rounded-full bg-white transition-all", activo ? "left-[21px]" : "left-[3px]")} />
      </button>
      {texto}
    </label>
  );
}

/** Capa (ventana dentro del panel) con encabezado de color, como «Nuevo producto». */
export function Capa({
  titulo,
  alCerrar,
  children,
  pie,
  ancho = "max-w-[1020px]",
}: {
  titulo: string;
  alCerrar: () => void;
  children: React.ReactNode;
  pie?: React.ReactNode;
  ancho?: string;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[rgba(15,23,42,0.55)] p-2 sm:p-5" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className={cn("flex max-h-full w-full flex-col overflow-hidden rounded-[6px] bg-white shadow-2xl", ancho)}>
        <div className="flex h-[60px] shrink-0 items-center justify-between bg-p-primario px-5 text-white">
          <h2 className="titulo-p text-[21px] font-semibold">{titulo}</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar sin guardar (Esc)" title="Cerrar sin guardar (Esc)" className="flex size-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/10">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {pie && <div className="flex shrink-0 justify-end gap-3 border-t border-p-borde bg-white px-5 py-3">{pie}</div>}
      </div>
    </div>
  );
}
