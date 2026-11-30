"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Producto } from "./tienda";

export type ItemCarrito = {
  producto_id: string;
  nombre: string;
  referencia: string;
  precio: number | null;
  imagen: string | null;
  categoria_id: string | null;
  cantidad: number;
  cantidad_minima: number;
  multiplo: number;
};

type Carrito = {
  items: ItemCarrito[];
  unidades: number;
  total: number;
  hayPreciosPendientes: boolean;
  abierto: boolean;
  setAbierto: (v: boolean) => void;
  agregar: (p: Producto, cantidad: number) => void;
  cambiarCantidad: (id: string, cantidad: number) => void;
  quitar: (id: string) => void;
  vaciar: () => void;
};

const CLAVE = "envasesdelatorre-carrito";
const Ctx = createContext<Carrito | null>(null);

// Almacén del carrito guardado en el navegador (localStorage).
const VACIO: ItemCarrito[] = [];
let cache: ItemCarrito[] | null = null;
const oyentes = new Set<() => void>();

function leer(): ItemCarrito[] {
  if (cache) return cache;
  try {
    const guardado = localStorage.getItem(CLAVE);
    cache = guardado ? (JSON.parse(guardado) as ItemCarrito[]) : VACIO;
  } catch {
    cache = VACIO;
  }
  return cache;
}

function guardar(items: ItemCarrito[]) {
  cache = items;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(items));
  } catch {
    // Sin almacenamiento disponible: el carrito vive solo en esta visita.
  }
  oyentes.forEach((o) => o());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  const alCambiarOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE) {
      cache = null;
      oyente();
    }
  };
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

function actualizar(cambio: (actual: ItemCarrito[]) => ItemCarrito[]) {
  guardar(cambio(leer()));
}

/** Ajusta una cantidad a la mínima y al múltiplo del producto. */
export function ajustarCantidad(cantidad: number, minima: number, multiplo: number) {
  const n = Math.max(minima, Math.round(cantidad / multiplo) * multiplo);
  return Number.isFinite(n) ? n : minima;
}

export function CarritoProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(suscribir, leer, () => VACIO);
  const [abierto, setAbierto] = useState(false);

  const agregar = useCallback((p: Producto, cantidad: number) => {
    actualizar((actual) => {
      const existe = actual.find((i) => i.producto_id === p.id);
      if (existe) {
        return actual.map((i) =>
          i.producto_id === p.id ? { ...i, cantidad: ajustarCantidad(i.cantidad + cantidad, p.cantidad_minima, p.multiplo) } : i,
        );
      }
      return [
        ...actual,
        {
          producto_id: p.id,
          nombre: p.nombre,
          referencia: p.referencia,
          precio: p.precio,
          imagen: p.imagen,
          categoria_id: p.categoria_id,
          cantidad: ajustarCantidad(cantidad, p.cantidad_minima, p.multiplo),
          cantidad_minima: p.cantidad_minima,
          multiplo: p.multiplo,
        },
      ];
    });
    setAbierto(true);
  }, []);

  const cambiarCantidad = useCallback((id: string, cantidad: number) => {
    actualizar((actual) =>
      actual.map((i) => (i.producto_id === id ? { ...i, cantidad: ajustarCantidad(cantidad, i.cantidad_minima, i.multiplo) } : i)),
    );
  }, []);

  const quitar = useCallback((id: string) => actualizar((actual) => actual.filter((i) => i.producto_id !== id)), []);
  const vaciar = useCallback(() => guardar(VACIO), []);

  const valor = useMemo<Carrito>(() => {
    const unidades = items.reduce((s, i) => s + i.cantidad, 0);
    const total = items.reduce((s, i) => s + (i.precio ?? 0) * i.cantidad, 0);
    const hayPreciosPendientes = items.some((i) => i.precio === null);
    return { items, unidades, total, hayPreciosPendientes, abierto, setAbierto, agregar, cambiarCantidad, quitar, vaciar };
  }, [items, abierto, agregar, cambiarCantidad, quitar, vaciar]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useCarrito() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCarrito debe usarse dentro de CarritoProvider");
  return c;
}
