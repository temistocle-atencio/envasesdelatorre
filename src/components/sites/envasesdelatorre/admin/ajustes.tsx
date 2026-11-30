"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type Valores = Record<string, string>;

export function AjustesPanel() {
  const [valores, setValores] = useState<Valores | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  useEffect(() => {
    supabase
      .from("ajustes")
      .select("clave, valor")
      .then(({ data }) => setValores(Object.fromEntries((data ?? []).map((a) => [a.clave, a.valor]))));
  }, []);

  if (!valores) return <p className="text-body">Cargando…</p>;
  const set = (clave: string, valor: string) => setValores({ ...valores, [clave]: valor });

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!valores) return;
    setGuardando(true);
    setMensaje(null);
    const filas = Object.entries({ ...valores, whatsapp_numero: (valores.whatsapp_numero || "").replace(/\D/g, "") }).map(([clave, valor]) => ({
      clave,
      valor,
    }));
    const { error } = await supabase.from("ajustes").upsert(filas);
    setGuardando(false);
    setMensaje(error ? { tipo: "error", texto: error.message } : { tipo: "ok", texto: "Ajustes guardados. La tienda ya los usa." });
  }

  return (
    <form onSubmit={guardar} className="max-w-[640px]">
      <h1 className="text-[26px] font-bold">Ajustes de la tienda</h1>
      <Tarjeta className="mt-5 space-y-5">
        <label className="block text-[14px] font-semibold">
          Número de WhatsApp de la tienda
          <input
            value={valores.whatsapp_numero ?? ""}
            onChange={(e) => set("whatsapp_numero", e.target.value)}
            placeholder="573001234567"
            inputMode="tel"
            className={campo}
          />
          <span className="mt-1 block text-[12px] font-normal text-body">
            Con 57 adelante y sin espacios. Con este número, el cliente envía su pedido por WhatsApp ya escrito. Si lo dejas vacío se usa el
            enlace de abajo.
          </span>
        </label>
        <label className="block text-[14px] font-semibold">
          Enlace de WhatsApp (respaldo)
          <input value={valores.whatsapp_enlace ?? ""} onChange={(e) => set("whatsapp_enlace", e.target.value)} className={campo} />
        </label>
        <label className="block text-[14px] font-semibold">
          Horario de atención
          <textarea
            rows={3}
            value={valores.horario ?? ""}
            onChange={(e) => set("horario", e.target.value)}
            placeholder={"Lunes a viernes: 8:00 a.m. a 6:00 p.m.\nSábados: 8:00 a.m. a 1:00 p.m."}
            className={campo}
          />
          <span className="mt-1 block text-[12px] font-normal text-body">Una línea por renglón. Se muestra en “Visítanos”.</span>
        </label>
        <label className="flex items-center gap-2 text-[14px] font-semibold">
          <input
            type="checkbox"
            checked={valores.modo_demo === "true"}
            onChange={(e) => set("modo_demo", e.target.checked ? "true" : "false")}
            className="size-4 accent-teal"
          />
          Modo demostración (muestra un aviso arriba de la tienda)
        </label>
        <label className="flex items-center gap-2 text-[14px] font-semibold">
          <input
            type="checkbox"
            checked={valores.domicilios !== "false"}
            onChange={(e) => set("domicilios", e.target.checked ? "true" : "false")}
            className="size-4 accent-teal"
          />
          Ofrecer domicilios
        </label>
        <label className="block text-[14px] font-semibold">
          Mensaje sobre domicilios
          <input value={valores.mensaje_domicilio ?? ""} onChange={(e) => set("mensaje_domicilio", e.target.value)} className={campo} />
        </label>
        {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}
        <Boton type="submit" disabled={guardando}>
          {guardando && <Loader2 className="size-4 animate-spin" />}
          Guardar ajustes
        </Boton>
      </Tarjeta>
    </form>
  );
}
