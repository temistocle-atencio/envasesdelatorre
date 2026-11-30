"use client";

import Image from "next/image";
import type { Session } from "@supabase/supabase-js";
import { Bell, BellRing, ChevronRight, Menu, X } from "lucide-react";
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

  // Ctrl+1 abre Vender desde cualquier sección, como en el escritorio.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "1") {
        e.preventDefault();
        setSeccion("vender");
        setGrupoAbierto(null);
      }
      if (e.key === "Escape") setGrupoAbierto(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
    setGrupoAbierto(null);
    setMenuMovil(false);
  };
  const nombreSeccion =
    menu.flatMap((e) => (e.tipo === "opcion" ? [e.opcion] : e.tipo === "grupo" ? e.opciones : [])).find((o) => o.id === seccion)?.nombre ?? "";
  const grupoMenu = menu.find((e) => e.tipo === "grupo" && e.nombre === grupoAbierto);

  // Barra lateral como la del programa de escritorio: 184 px, títulos en mayúscula, la opción activa en blanco.
  const item = (activo: boolean) =>
    cn(
      "titulo-p flex h-[39px] w-full cursor-pointer items-center justify-between rounded-[5px] px-3 text-left text-[15px] font-semibold transition-colors",
      activo ? "bg-white text-p-primario" : "text-white hover:bg-white/10",
    );

  return (
    <div className="flex min-h-screen">
      {menuMovil && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenuMovil(false)} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[184px] shrink-0 flex-col bg-p-primario text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          menuMovil ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} aria-label="Ir a la tienda" className="flex h-[58px] shrink-0 items-center px-4">
          <span className="rounded-[5px] bg-white px-2 py-1">
            <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[34px] w-auto" />
          </span>
        </a>
        <nav className="flex-1 overflow-y-auto px-4 pb-4" aria-label="Menú del panel">
          {menu.map((e) => {
            if (e.tipo === "titulo") {
              if (e.soloAdmin && !esAdmin) return null;
              return (
                <p key={e.nombre} className="titulo-p mt-[18px] mb-[6px] px-3 text-[12px] font-semibold tracking-[0.04em] text-white/85 uppercase">
                  {e.nombre}
                </p>
              );
            }
            if (e.tipo === "opcion") {
              if (!puede(e.opcion)) return null;
              return (
                <button key={e.opcion.id} type="button" onClick={() => ir(e.opcion.id)} className={cn(item(seccion === e.opcion.id), "mb-[5px]")}>
                  {e.opcion.nombre}
                  {e.opcion.id === "vender" && <span className="font-[family-name:var(--font-inter)] text-[12px] font-normal opacity-80">Ctrl+1</span>}
                </button>
              );
            }
            const opciones = e.opciones.filter(puede);
            if (opciones.length === 0) return null;
            const contieneActiva = opciones.some((o) => o.id === seccion);
            return (
              <button
                key={e.nombre}
                type="button"
                aria-expanded={grupoAbierto === e.nombre}
                onClick={() => setGrupoAbierto(grupoAbierto === e.nombre ? null : e.nombre)}
                className={cn(item(contieneActiva || grupoAbierto === e.nombre), "mb-[5px]")}
              >
                {e.nombre}
                <ChevronRight className="size-4" strokeWidth={2.2} />
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Submenú que se abre al lado, como en el escritorio */}
      {grupoMenu && grupoMenu.tipo === "grupo" && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setGrupoAbierto(null)} />
          <div className="fixed top-0 bottom-0 left-0 z-50 w-[300px] bg-p-profundo px-4 pt-[26px] text-white shadow-2xl lg:left-[184px]">
            <p className="titulo-p mb-4 px-3 text-[13px] font-semibold tracking-[0.04em] uppercase">{grupoMenu.nombre}</p>
            {grupoMenu.opciones.filter(puede).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => ir(o.id)}
                className={cn(
                  "mb-1 flex h-[46px] w-full cursor-pointer items-center rounded-[5px] border-2 px-3 text-left text-[16px]",
                  seccion === o.id ? "border-white" : "border-transparent hover:border-white/40",
                )}
              >
                {o.nombre}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior */}
        <header className="sticky top-0 z-30 flex h-[58px] shrink-0 items-center gap-4 bg-p-profundo px-4 text-white sm:px-5">
          <button type="button" onClick={() => setMenuMovil(true)} aria-label="Abrir menú del panel" className="flex size-9 cursor-pointer items-center justify-center rounded-[5px] hover:bg-white/10 lg:hidden">
            <Menu className="size-6" />
          </button>
          <p className="min-w-0 truncate text-[14px]">
            {nombreSeccion} <span className="mx-1 opacity-70">·</span> <span className="titulo-p font-semibold">{brand.name}</span>
          </p>
          <div className="ml-auto flex items-center gap-5">
            <Reloj />
            <button
              type="button"
              onClick={() => {
                if (aviso) ir("pedidos");
                setAviso(null);
              }}
              aria-label={aviso ? "Hay un pedido nuevo" : "Avisos"}
              title={aviso ? `Pedido nuevo #${String(aviso.numero).padStart(4, "0")} de ${aviso.nombre}` : "Sin avisos nuevos"}
              className="relative cursor-pointer"
            >
              <Bell className={cn("size-[22px]", aviso && "animate-bounce")} strokeWidth={1.8} />
              {aviso && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-[#f28c1b]" />}
            </button>
            <p className="hidden text-[14px] sm:block">
              {perfil.nombre || session.user.email} <span className="opacity-70">·</span> {esAdmin ? "Administrador" : "Vendedor"}
            </p>
            <button type="button" onClick={salir} className="titulo-p h-[33px] cursor-pointer rounded-[3px] bg-white px-3 text-[13px] font-semibold text-p-primario hover:bg-p-suave">
              Salir
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6">
        {aviso && (
          <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-[5px] bg-p-acento px-4 py-3 text-white shadow">
            <BellRing className="size-5" />
            <p className="titulo-p flex-1 font-semibold">¡Pedido nuevo #{String(aviso.numero).padStart(4, "0")} de {aviso.nombre}!</p>
            <button type="button" onClick={() => { ir("pedidos"); setAviso(null); }} className="titulo-p h-8 cursor-pointer rounded-[3px] bg-white px-3 text-[13px] font-semibold text-p-acento">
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
            className="mb-4 flex w-full cursor-pointer items-center gap-2 rounded-[5px] border border-p-borde bg-white px-4 py-2.5 text-left text-[13px] text-p-texto"
          >
            <BellRing className="size-4 text-p-primario" />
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
    </div>
  );
}

/** Hora de Colombia en la barra superior (como «8:31 p.m.» en el escritorio). */
function Reloj() {
  const [hora, setHora] = useState("");
  useEffect(() => {
    const poner = () => setHora(new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" }).format(new Date()));
    const id = window.setInterval(poner, 30000);
    const primera = window.setTimeout(poner, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(primera);
    };
  }, []);
  return <span className="titulo-p hidden text-[14px] font-semibold md:inline">{hora}</span>;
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
