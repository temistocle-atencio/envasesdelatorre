"use client";

import Image from "next/image";
import type { Session } from "@supabase/supabase-js";
import { ClipboardList, LogOut, Package, Settings, Tags, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { ASSET, brand } from "../data";
import { Acceso } from "./acceso";
import { AjustesPanel } from "./ajustes";
import { CategoriasPanel } from "./categorias";
import { PedidosPanel } from "./pedidos";
import { ProductosPanel } from "./productos";
import { Boton, Tarjeta } from "./ui";
import { UsuariosPanel } from "./usuarios";

export type Perfil = { id: string; nombre: string; correo: string; rol: "admin" | "vendedor" | null };

type Seccion = "pedidos" | "productos" | "categorias" | "usuarios" | "ajustes";

const secciones: { id: Seccion; nombre: string; Icono: typeof Package; soloAdmin: boolean }[] = [
  { id: "pedidos", nombre: "Pedidos", Icono: ClipboardList, soloAdmin: false },
  { id: "productos", nombre: "Productos", Icono: Package, soloAdmin: false },
  { id: "categorias", nombre: "Categorías", Icono: Tags, soloAdmin: true },
  { id: "usuarios", nombre: "Usuarios", Icono: Users, soloAdmin: true },
  { id: "ajustes", nombre: "Ajustes", Icono: Settings, soloAdmin: true },
];

export function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);
  const [seccion, setSeccion] = useState<Seccion>("pedidos");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => {
      setSession(s);
      if (!s) {
        setPerfil(null);
        setCargando(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const usuarioId = session?.user.id;
  useEffect(() => {
    if (!usuarioId) return;
    supabase
      .from("perfiles")
      .select("id, nombre, correo, rol")
      .eq("id", usuarioId)
      .maybeSingle()
      .then(({ data }) => {
        setPerfil((data as Perfil) ?? null);
        setCargando(false);
      });
  }, [usuarioId]);

  if (cargando) return <p className="py-32 text-center text-body">Cargando…</p>;
  if (!session) return <Acceso />;

  const salir = () => supabase.auth.signOut();

  if (!perfil?.rol) {
    return (
      <div className="mx-auto max-w-[460px] px-5 py-24">
        <Tarjeta className="p-8 text-center">
          <h1 className="text-[22px] font-bold">Cuenta en espera</h1>
          <p className="mt-2 text-[15px] text-body">
            Tu cuenta ({session.user.email}) ya está creada. Un administrador de la tienda debe darte acceso desde el panel, en la sección
            Usuarios.
          </p>
          <Boton variante="suave" className="mt-6" onClick={salir}>
            Cerrar sesión
          </Boton>
        </Tarjeta>
      </div>
    );
  }

  const esAdmin = perfil.rol === "admin";
  const visibles = secciones.filter((s) => esAdmin || !s.soloAdmin);

  return (
    <div className="lg:flex">
      <aside className="border-b border-black/5 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-[240px] lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block">
          <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} aria-label="Ir a la tienda">
            <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[48px] w-auto" />
          </a>
          <div className="text-right lg:mt-4 lg:text-left">
            <p className="text-[13px] font-semibold">{perfil.nombre || session.user.email}</p>
            <p className="text-[12px] text-body">{esAdmin ? "Administrador" : "Vendedor"}</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          {visibles.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSeccion(s.id)}
              className={cn(
                "flex shrink-0 cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-semibold transition-colors",
                seccion === s.id ? "bg-teal text-white" : "text-ink hover:bg-mint",
              )}
            >
              <s.Icono className="size-[18px]" />
              {s.nombre}
            </button>
          ))}
          <button
            type="button"
            onClick={salir}
            className="flex shrink-0 cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-body hover:bg-plum-soft hover:text-plum lg:mt-6"
          >
            <LogOut className="size-[18px]" />
            Salir
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">
        {seccion === "pedidos" && <PedidosPanel esAdmin={esAdmin} />}
        {seccion === "productos" && <ProductosPanel esAdmin={esAdmin} />}
        {seccion === "categorias" && esAdmin && <CategoriasPanel />}
        {seccion === "usuarios" && esAdmin && <UsuariosPanel miId={perfil.id} />}
        {seccion === "ajustes" && esAdmin && <AjustesPanel />}
      </main>
    </div>
  );
}
