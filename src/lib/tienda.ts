"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export type Categoria = {
  id: string;
  nombre: string;
  descripcion: string;
  orden: number;
  activa: boolean;
};

export type Producto = {
  id: string;
  nombre: string;
  categoria_id: string | null;
  descripcion: string;
  referencia: string;
  precio: number | null;
  cantidad_minima: number;
  multiplo: number;
  existencias: number | null;
  agotado: boolean;
  activo: boolean;
  destacado: boolean;
  imagen: string | null;
  orden: number;
  codigo_barras: string;
  unidad?: string;
  imagen_url?: string;
  en_linea?: boolean;
  precio_mayor?: number | null;
  caracteristicas?: { caracteristica: string; valor: string }[];
  nota_garantia?: string;
  /** Datos que solo llegan al panel del personal. */
  costo?: number | null;
  tipo?: "producto" | "insumo" | "receta";
  impuesto?: number;
  vence?: string | null;
  maneja_inventario?: boolean;
  margen?: number | null;
  stock_minimo?: number;
  bodegas?: { bodega: string; stock: number; minimo: number }[];
  imeis?: string[];
  lotes?: { numero: string; vence: string; cantidad: number }[];
};

/** Columnas que puede leer la tienda pública (sin el valor de compra). */
export const COLUMNAS_PUBLICAS =
  "id, nombre, categoria_id, descripcion, referencia, precio, cantidad_minima, multiplo, existencias, agotado, activo, destacado, imagen, orden, codigo_barras, unidad, imagen_url, en_linea, precio_mayor, caracteristicas, nota_garantia";

export const METODOS_PAGO = ["Efectivo", "Nequi", "Daviplata", "Transferencia", "Tarjeta"];

export type EstadoPedido = "nuevo" | "confirmado" | "listo" | "enviado" | "entregado" | "cancelado";

export const estados: { id: EstadoPedido; nombre: string; color: string }[] = [
  { id: "nuevo", nombre: "Nuevo", color: "bg-plum text-white" },
  { id: "confirmado", nombre: "Confirmado", color: "bg-teal-light text-white" },
  { id: "listo", nombre: "Listo para recoger", color: "bg-leaf text-white" },
  { id: "enviado", nombre: "Enviado", color: "bg-teal text-white" },
  { id: "entregado", nombre: "Entregado", color: "bg-ink/80 text-white" },
  { id: "cancelado", nombre: "Cancelado", color: "bg-black/10 text-ink" },
];

export type Ajustes = Record<string, string>;

export function formatoPesos(valor: number) {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(valor);
}

/** Enlace de WhatsApp de la tienda, con mensaje si hay número configurado. */
export function enlaceWhatsApp(ajustes: Ajustes, mensaje?: string) {
  const numero = (ajustes.whatsapp_numero || "").replace(/\D/g, "");
  if (numero) return `https://wa.me/${numero}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ""}`;
  return ajustes.whatsapp_enlace || "https://wa.me/qr/2HTN73WP56UKO1";
}

/** Enlace para escribirle a un cliente por WhatsApp (números de Colombia sin el 57 se completan). */
export function enlaceWhatsAppCliente(telefono: string, mensaje: string) {
  let numero = telefono.replace(/\D/g, "");
  if (numero.length === 10) numero = `57${numero}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function useCatalogo() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    Promise.all([
      supabase.from("categorias").select("*").eq("activa", true).order("orden"),
      supabase.from("productos").select(COLUMNAS_PUBLICAS).eq("activo", true).order("orden").order("nombre"),
    ]).then(([c, p]) => {
      if (!activo) return;
      if (c.error || p.error) setError("No pudimos cargar el catálogo. Revisa tu conexión e intenta de nuevo.");
      setCategorias((c.data as Categoria[]) ?? []);
      setProductos((p.data as Producto[]) ?? []);
      setCargando(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  return { categorias, productos, cargando, error };
}

export function useAjustes() {
  const [ajustes, setAjustes] = useState<Ajustes>({});
  useEffect(() => {
    let activo = true;
    supabase
      .from("ajustes")
      .select("clave, valor")
      .then(({ data }) => {
        if (!activo || !data) return;
        setAjustes(Object.fromEntries(data.map((a) => [a.clave, a.valor])));
      });
    return () => {
      activo = false;
    };
  }, []);
  return ajustes;
}
