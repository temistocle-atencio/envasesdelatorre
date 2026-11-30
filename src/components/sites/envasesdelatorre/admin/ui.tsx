import { cn } from "@/lib/utils";

export const campo =
  "mt-1 w-full rounded-[12px] border-2 border-black/10 bg-white px-3 py-2.5 text-[14px] text-ink outline-none transition-colors focus:border-teal disabled:bg-black/[0.03] disabled:text-body";

export function Boton({
  variante = "primario",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: "primario" | "secundario" | "peligro" | "suave" }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variante === "primario" && "bg-teal text-white hover:bg-teal-dark",
        variante === "secundario" && "border-2 border-teal text-teal hover:bg-mint",
        variante === "peligro" && "bg-plum-soft text-plum hover:bg-plum hover:text-white",
        variante === "suave" && "bg-black/5 text-ink hover:bg-black/10",
        className,
      )}
    />
  );
}

export function Tarjeta({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("rounded-[20px] bg-white p-5 shadow-[0_4px_16px_rgba(42,42,42,0.06)]", className)} />;
}

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={cn(
        "rounded-[12px] px-4 py-3 text-[14px] font-semibold",
        tipo === "error" ? "bg-plum-soft text-plum" : "bg-mint text-teal",
      )}
    >
      {children}
    </p>
  );
}
