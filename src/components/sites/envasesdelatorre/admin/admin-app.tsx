"use client";

import Image from "next/image";
import type { Session } from "@supabase/supabase-js";
import { BellRing, ChevronRight, LogOut, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { ASSET, brand } from "../data";
import { Acceso } from "./acceso";
import { AjustesPanel } from "./ajustes";
import { CategoriasPanel } from "./categorias";
import { HistorialComprasPanel, NuevaCompraPanel } from "./compras";
import { CuentasPorCobrarPanel, CuentasPorPagarPanel, FlujoPanel } from "./cuentas";
import { CategoriasGastoPanel, GastosPanel } from "./gastos";
import { GastosFijosPanel, GastosPorCategoriaPanel, PresupuestoPanel } from "./gastos-extra";
import { OrdenesPanel } from "./ordenes";
import { VenderPanel } from "./vender";
import { ProveedoresPanel } from "./proveedores";
import { PedidosPanel } from "./pedidos";
import { ProductosPanel } from "./productos";
import { ResumenPanel } from "./resumen";
import { Boton, Tarjeta } from "./ui";
import { UsuariosPanel } from "./usuarios";

export type Perfil = { id: string; nombre: string; correo: string; rol: "admin" | "vendedor" | null };

type Seccion =
  | "vender"
  | "ordenes"
  | "gastos-fijos"
  | "gastos-categoria"
  | "presupuesto"
  | "resumen"
  | "pedidos"
  | "productos"
  | "categorias"
  | "nueva-compra"
  | "historial-compras"
  | "proveedores"
  | "gastos"
  | "categorias-gasto"
  | "por-cobrar"
  | "por-pagar"
  | "flujo"
  | "usuarios"
  | "ajustes";

type Opcion = { id: Seccion; nombre: string; soloAdmin?: boolean };
type Entrada = { tipo: "titulo"; nombre: string; soloAdmin?: boolean } | { tipo: "opcion"; opcion: Opcion } | { tipo: "grupo"; nombre: string; opciones: Opcion[] };

// Menú con la misma estructura del panel de escritorio: secciones y grupos con submenú.
const menu: Entrada[] = [
  { tipo: "titulo", nombre: "Tienda" },
  { tipo: "opcion", opcion: { id: "vender", nombre: "Vender" } },
  { tipo: "opcion", opcion: { id: "resumen", nombre: "Resumen" } },
  { tipo: "opcion", opcion: { id: "pedidos", nombre: "Pedidos en línea" } },
  {
    tipo: "grupo",
    nombre: "Inventario",
    opciones: [
      { id: "productos", nombre: "Productos" },
      { id: "categorias", nombre: "Categorías", soloAdmin: true },
    ],
  },
  {
    tipo: "grupo",
    nombre: "Compras",
    opciones: [
      { id: "nueva-compra", nombre: "Nueva compra", soloAdmin: true },
      { id: "ordenes", nombre: "Órdenes de compra", soloAdmin: true },
      { id: "historial-compras", nombre: "Historial de compras", soloAdmin: true },
      { id: "proveedores", nombre: "Proveedores", soloAdmin: true },
    ],
  },
  {
    tipo: "grupo",
    nombre: "Gastos",
    opciones: [
      { id: "gastos", nombre: "Gastos", soloAdmin: true },
      { id: "gastos-fijos", nombre: "Gastos fijos", soloAdmin: true },
      { id: "categorias-gasto", nombre: "Categorías de gastos", soloAdmin: true },
      { id: "gastos-categoria", nombre: "Gastos por categoría", soloAdmin: true },
      { id: "presupuesto", nombre: "Presupuesto", soloAdmin: true },
    ],
  },
  {
    tipo: "grupo",
    nombre: "Cuentas",
    opciones: [
      { id: "por-cobrar", nombre: "Cuentas por cobrar" },
      { id: "por-pagar", nombre: "Cuentas por pagar", soloAdmin: true },
      { id: "flujo", nombre: "Flujo de efectivo", soloAdmin: true },
    ],
  },
  { tipo: "titulo", nombre: "Ajustes", soloAdmin: true },
  { tipo: "opcion", opcion: { id: "usuarios", nombre: "Usuarios", soloAdmin: true } },
  { tipo: "opcion", opcion: { id: "ajustes", nombre: "Configuración", soloAdmin: true } },
];

const soloAdmin = new Set<Seccion>(
  menu.flatMap((e) => (e.tipo === "opcion" ? [e.opcion] : e.tipo === "grupo" ? e.opciones : [])).filter((o) => o.soloAdmin).map((o) => o.id),
);

export function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);
  const [seccion, setSeccion] = useState<Seccion>("resumen");
  const [grupoAbierto, setGrupoAbierto] = useState<string | null>(null);
  const [menuMovil, setMenuMovil] = useState(false);
  const [aviso, setAviso] = useState<{ numero: number; nombre: string } | null>(null);
  const audio = useRef<AudioContext | null>(null);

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

  const tieneRol = Boolean(perfil?.rol);
  useEffect(() => {
    if (!tieneRol) return;
    // El navegador solo deja sonar audio después de que la persona toca la página.
    const activarAudio = () => {
      if (!audio.current) audio.current = new AudioContext();
      void audio.current.resume();
    };
    document.addEventListener("pointerdown", activarAudio);
    const canal = supabase
      .channel("avisos-pedidos")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "pedidos" }, (cambio) => {
        const nuevo = cambio.new as { numero: number; cliente_nombre: string; canal?: string };
        if (nuevo.canal === "local") return; // las ventas del mostrador no son pedidos por atender
        setAviso({ numero: nuevo.numero, nombre: nuevo.cliente_nombre });
        sonar(audio.current);
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`Pedido nuevo #${String(nuevo.numero).padStart(4, "0")}`, { body: nuevo.cliente_nombre });
        }
      })
      .subscribe();
    return () => {
      document.removeEventListener("pointerdown", activarAudio);
      supabase.removeChannel(canal);
    };
  }, [tieneRol]);

  useEffect(() => {
    document.title = aviso ? "(1) Pedido nuevo | Panel" : "Panel | Envases De La Torre";
  }, [aviso]);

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
  const puede = (o: Opcion) => esAdmin || !o.soloAdmin;
  const ir = (id: Seccion) => {
    setSeccion(id);
    setMenuMovil(false);
  };
  const itemClase = (activo: boolean) =>
    cn(
      "flex w-full cursor-pointer items-center justify-between rounded-[10px] px-4 py-2.5 text-left text-[15px] font-semibold transition-colors",
      activo ? "bg-white text-teal-dark" : "text-white hover:bg-white/10",
    );

  return (
    <div className="lg:flex">
      <div className="flex items-center justify-between border-b border-black/5 bg-white px-4 py-3 lg:hidden">
        <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[40px] w-auto" />
        <button type="button" onClick={() => setMenuMovil(true)} aria-label="Abrir menú del panel" className="flex size-10 cursor-pointer items-center justify-center rounded-full text-teal hover:bg-mint">
          <Menu className="size-6" />
        </button>
      </div>
      {menuMovil && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenuMovil(false)} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col overflow-y-auto bg-teal-dark text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          menuMovil ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} aria-label="Ir a la tienda" className="rounded-[12px] bg-white px-3 py-2">
            <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[40px] w-auto" />
          </a>
          <button type="button" onClick={() => setMenuMovil(false)} aria-label="Cerrar menú" className="cursor-pointer lg:hidden">
            <X className="size-6" />
          </button>
        </div>
        <div className="px-5 pt-3 pb-2">
          <p className="truncate text-[13px] font-semibold">{perfil.nombre || session.user.email}</p>
          <p className="text-[12px] text-white/60">{esAdmin ? "Administrador" : "Vendedor"}</p>
        </div>
        <nav className="flex-1 px-3 pb-4" aria-label="Menú del panel">
          {menu.map((e) => {
            if (e.tipo === "titulo") {
              if (e.soloAdmin && !esAdmin) return null;
              return (
                <p key={e.nombre} className="mt-5 mb-1 px-4 text-[12px] font-bold tracking-wider text-white/60 uppercase">
                  {e.nombre}
                </p>
              );
            }
            if (e.tipo === "opcion") {
              if (!puede(e.opcion)) return null;
              return (
                <button key={e.opcion.id} type="button" onClick={() => ir(e.opcion.id)} className={itemClase(seccion === e.opcion.id)}>
                  {e.opcion.nombre}
                </button>
              );
            }
            const opciones = e.opciones.filter(puede);
            if (opciones.length === 0) return null;
            const contieneActiva = opciones.some((o) => o.id === seccion);
            const abierto = grupoAbierto === e.nombre || (grupoAbierto === null && contieneActiva);
            return (
              <div key={e.nombre}>
                <button
                  type="button"
                  aria-expanded={abierto}
                  onClick={() => setGrupoAbierto(abierto ? "" : e.nombre)}
                  className={itemClase(contieneActiva && !abierto)}
                >
                  {e.nombre}
                  <ChevronRight className={cn("size-4 transition-transform", abierto && "rotate-90")} />
                </button>
                {abierto && (
                  <div className="mt-1 mb-2 ml-3 border-l border-white/20 pl-2">
                    {opciones.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => ir(o.id)}
                        className={cn(
                          "block w-full cursor-pointer rounded-[8px] px-3 py-2 text-left text-[14px] transition-colors",
                          seccion === o.id ? "bg-white font-semibold text-teal-dark" : "text-white/85 hover:bg-white/10",
                        )}
                      >
                        {o.nombre}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <button type="button" onClick={salir} className="mt-6 flex w-full cursor-pointer items-center gap-2 rounded-[10px] px-4 py-2.5 text-[15px] font-semibold text-white/80 hover:bg-white/10">
            <LogOut className="size-[18px]" />
            Salir
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">
        {aviso && (
          <div role="status" className="mb-5 flex flex-wrap items-center gap-3 rounded-[16px] bg-plum px-5 py-4 text-white shadow-lg">
            <BellRing className="size-5 animate-bounce" />
            <p className="flex-1 font-semibold">
              ¡Pedido nuevo #{String(aviso.numero).padStart(4, "0")} de {aviso.nombre}!
            </p>
            <button
              type="button"
              onClick={() => {
                setSeccion("pedidos");
                setAviso(null);
              }}
              className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-plum"
            >
              Ver pedidos
            </button>
            <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso" className="cursor-pointer">
              <X className="size-5" />
            </button>
          </div>
        )}
        {typeof Notification !== "undefined" && Notification.permission === "default" && (
          <button
            type="button"
            onClick={() => void Notification.requestPermission()}
            className="mb-5 flex w-full cursor-pointer items-center gap-2 rounded-[14px] bg-mint px-4 py-3 text-left text-[13px] font-semibold text-teal"
          >
            <BellRing className="size-4" />
            Activar notificaciones del navegador para enterarte de pedidos nuevos aunque estés en otra pestaña
          </button>
        )}
        {soloAdmin.has(seccion) && !esAdmin ? (
          <Tarjeta className="py-14 text-center text-body">Esta sección es solo para administradores.</Tarjeta>
        ) : (
          <>
            {seccion === "vender" && <VenderPanel atiende={perfil.nombre || session.user.email || "Personal"} />}
            {seccion === "resumen" && <ResumenPanel irA={setSeccion} />}
            {seccion === "ordenes" && <OrdenesPanel />}
            {seccion === "gastos-fijos" && <GastosFijosPanel />}
            {seccion === "gastos-categoria" && <GastosPorCategoriaPanel />}
            {seccion === "presupuesto" && <PresupuestoPanel />}
            {seccion === "pedidos" && <PedidosPanel esAdmin={esAdmin} />}
            {seccion === "productos" && <ProductosPanel esAdmin={esAdmin} />}
            {seccion === "categorias" && <CategoriasPanel />}
            {seccion === "nueva-compra" && <NuevaCompraPanel alGuardar={() => undefined} />}
            {seccion === "historial-compras" && <HistorialComprasPanel />}
            {seccion === "proveedores" && <ProveedoresPanel />}
            {seccion === "gastos" && <GastosPanel />}
            {seccion === "categorias-gasto" && <CategoriasGastoPanel />}
            {seccion === "por-cobrar" && <CuentasPorCobrarPanel esAdmin={esAdmin} />}
            {seccion === "por-pagar" && <CuentasPorPagarPanel />}
            {seccion === "flujo" && <FlujoPanel />}
            {seccion === "usuarios" && <UsuariosPanel miId={perfil.id} />}
            {seccion === "ajustes" && <AjustesPanel />}
          </>
        )}
      </main>
    </div>
  );
}

/** Dos tonos cortos para avisar de un pedido nuevo. */
function sonar(ctx: AudioContext | null) {
  if (!ctx) return;
  [0, 0.18].forEach((retraso, i) => {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.frequency.value = i === 0 ? 880 : 1175;
    vol.gain.setValueAtTime(0.0001, ctx.currentTime + retraso);
    vol.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + retraso + 0.02);
    vol.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + retraso + 0.16);
    osc.connect(vol).connect(ctx.destination);
    osc.start(ctx.currentTime + retraso);
    osc.stop(ctx.currentTime + retraso + 0.17);
  });
}
