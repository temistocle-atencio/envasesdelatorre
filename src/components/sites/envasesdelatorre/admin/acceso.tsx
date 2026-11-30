"use client";

import Image from "next/image";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { ASSET, brand } from "../data";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type Modo = "entrar" | "registro" | "recuperar";

export function Acceso() {
  const [modo, setModo] = useState<Modo>("entrar");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const correo = String(f.get("correo") || "").trim();
    const clave = String(f.get("clave") || "");
    const volverA = `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/admin/`;
    setError(null);
    setOk(null);
    setEnviando(true);
    if (modo === "entrar") {
      const { error: err } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
      if (err) setError(err.message === "Invalid login credentials" ? "Correo o contraseña incorrectos." : err.message);
    } else if (modo === "registro") {
      const { error: err } = await supabase.auth.signUp({
        email: correo,
        password: clave,
        options: { data: { nombre: String(f.get("nombre") || "") }, emailRedirectTo: volverA },
      });
      if (err) setError(err.message);
      else setOk("Te enviamos un correo para confirmar tu cuenta. Después, un administrador te dará acceso.");
    } else {
      const { error: err } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: volverA });
      if (err) setError(err.message);
      else setOk("Si el correo existe, te llegó un enlace para entrar y cambiar la contraseña.");
    }
    setEnviando(false);
  }

  const titulos: Record<Modo, string> = { entrar: "Entrar al panel", registro: "Crear cuenta del personal", recuperar: "Recuperar acceso" };

  return (
    <div className="mx-auto max-w-[420px] px-5 py-16">
      <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="mx-auto h-[72px] w-auto" />
      <Tarjeta className="mt-6 p-7">
        <h1 className="text-[22px] font-bold">{titulos[modo]}</h1>
        <form onSubmit={enviar} className="mt-5 space-y-4">
          {modo === "registro" && (
            <label className="block text-[14px] font-semibold">
              Nombre
              <input name="nombre" required className={campo} autoComplete="name" />
            </label>
          )}
          <label className="block text-[14px] font-semibold">
            Correo
            <input name="correo" type="email" required className={campo} autoComplete="email" />
          </label>
          {modo !== "recuperar" && (
            <label className="block text-[14px] font-semibold">
              Contraseña
              <input
                name="clave"
                type="password"
                required
                minLength={8}
                className={campo}
                autoComplete={modo === "registro" ? "new-password" : "current-password"}
              />
            </label>
          )}
          {error && <Aviso>{error}</Aviso>}
          {ok && <Aviso tipo="ok">{ok}</Aviso>}
          <Boton type="submit" disabled={enviando} className="w-full py-3">
            {enviando && <Loader2 className="size-4 animate-spin" />}
            {modo === "entrar" ? "Entrar" : modo === "registro" ? "Crear cuenta" : "Enviar enlace"}
          </Boton>
        </form>
        <div className="mt-5 flex flex-col gap-2 text-center text-[13px]">
          {modo !== "entrar" && (
            <button type="button" onClick={() => setModo("entrar")} className="cursor-pointer font-semibold text-teal hover:underline">
              Ya tengo cuenta
            </button>
          )}
          {modo !== "registro" && (
            <button type="button" onClick={() => setModo("registro")} className="cursor-pointer font-semibold text-teal hover:underline">
              Soy del personal y no tengo cuenta
            </button>
          )}
          {modo === "entrar" && (
            <button type="button" onClick={() => setModo("recuperar")} className="cursor-pointer text-body hover:underline">
              Olvidé mi contraseña
            </button>
          )}
        </div>
      </Tarjeta>
    </div>
  );
}
