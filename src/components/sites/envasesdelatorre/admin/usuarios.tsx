"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Perfil } from "./admin-app";
import { Aviso, campo, Tarjeta } from "./ui";

export function UsuariosPanel({ miId }: { miId: string }) {
  const [perfiles, setPerfiles] = useState<(Perfil & { creado_en: string })[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("perfiles")
      .select("id, nombre, correo, rol, creado_en")
      .order("creado_en")
      .then(({ data }) => setPerfiles((data as (Perfil & { creado_en: string })[]) ?? []));
  }, [version]);

  async function cambiarRol(id: string, rol: string) {
    setError(null);
    const { error: err } = await supabase.from("perfiles").update({ rol: rol || null }).eq("id", id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  const pendientes = perfiles.filter((p) => !p.rol).length;

  return (
    <div className="max-w-[820px]">
      <h1 className="text-[26px] font-bold">Usuarios del personal</h1>
      <p className="text-[14px] text-body">
        Cada persona crea su cuenta en <b>/admin</b> con “Soy del personal y no tengo cuenta”. Luego aquí le das un rol.
        {pendientes > 0 && <b className="text-plum"> Hay {pendientes} cuenta(s) esperando acceso.</b>}
      </p>
      <Tarjeta className="mt-4 bg-mint text-[13px] shadow-none">
        <b>Administrador:</b> todo (productos, precios, pedidos, usuarios y ajustes). <b>Vendedor:</b> atiende pedidos y cambia existencias o
        agotados. <b>Sin acceso:</b> no puede entrar al panel.
      </Tarjeta>
      {error && (
        <div className="mt-4">
          <Aviso>{error}</Aviso>
        </div>
      )}
      <ul className="mt-4 space-y-2">
        {perfiles.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-[16px] bg-white p-4 shadow-[0_2px_10px_rgba(42,42,42,0.05)]">
            <div className="min-w-[200px] flex-1">
              <p className="font-semibold">
                {p.nombre || "Sin nombre"} {p.id === miId && <span className="text-[12px] text-body">(tú)</span>}
              </p>
              <p className="text-[13px] text-body">{p.correo}</p>
            </div>
            <select
              aria-label={`Rol de ${p.correo}`}
              value={p.rol ?? ""}
              disabled={p.id === miId}
              onChange={(e) => cambiarRol(p.id, e.target.value)}
              className={`${campo} mt-0 w-[180px]`}
            >
              <option value="">Sin acceso</option>
              <option value="vendedor">Vendedor</option>
              <option value="admin">Administrador</option>
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}
