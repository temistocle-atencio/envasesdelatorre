"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Categoria } from "@/lib/tienda";
import { CategoryIcon } from "../category-icon";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

function aIdentificador(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function CategoriasPanel() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [nueva, setNueva] = useState("");

  useEffect(() => {
    supabase
      .from("categorias")
      .select("*")
      .order("orden")
      .then(({ data }) => setCategorias((data as Categoria[]) ?? []));
  }, [version]);

  async function guardar(c: Categoria) {
    setError(null);
    const { error: err } = await supabase
      .from("categorias")
      .update({ nombre: c.nombre, descripcion: c.descripcion, orden: c.orden, activa: c.activa })
      .eq("id", c.id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    const id = aIdentificador(nueva);
    if (!id) return;
    const { error: err } = await supabase.from("categorias").insert({ id, nombre: nueva.trim(), orden: categorias.length + 1 });
    if (err) setError(err.code === "23505" ? "Ya existe una categoría con ese nombre." : err.message);
    else {
      setNueva("");
      setVersion((v) => v + 1);
    }
  }

  async function borrar(c: Categoria) {
    if (!window.confirm(`¿Borrar la categoría "${c.nombre}"? Sus productos quedan sin categoría.`)) return;
    const { error: err } = await supabase.from("categorias").delete().eq("id", c.id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  const cambiar = (id: string, cambios: Partial<Categoria>) =>
    setCategorias((actual) => actual.map((c) => (c.id === id ? { ...c, ...cambios } : c)));

  return (
    <div className="max-w-[820px]">
      <h1 className="text-[26px] font-bold">Categorías</h1>
      <p className="text-[14px] text-body">Se muestran en la tienda en este orden.</p>

      <form onSubmit={crear} className="mt-5 flex gap-2">
        <input value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Nueva categoría, ej: Velas" className={`${campo} mt-0 max-w-[320px]`} />
        <Boton type="submit" disabled={!nueva.trim()}>
          <Plus className="size-4" />
          Agregar
        </Boton>
      </form>

      {error && (
        <div className="mt-4">
          <Aviso>{error}</Aviso>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {categorias.map((c) => (
          <Tarjeta key={c.id} className="flex flex-wrap items-end gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-plum-soft text-plum">
              <CategoryIcon categoria={c.id} className="size-5" />
            </span>
            <label className="min-w-[150px] flex-1 text-[13px] font-semibold">
              Nombre
              <input value={c.nombre} onChange={(e) => cambiar(c.id, { nombre: e.target.value })} className={campo} />
            </label>
            <label className="min-w-[200px] flex-[2] text-[13px] font-semibold">
              Descripción
              <input value={c.descripcion} onChange={(e) => cambiar(c.id, { descripcion: e.target.value })} className={campo} />
            </label>
            <label className="w-[80px] text-[13px] font-semibold">
              Orden
              <input type="number" value={c.orden} onChange={(e) => cambiar(c.id, { orden: Number(e.target.value) })} className={campo} />
            </label>
            <label className="flex items-center gap-2 pb-3 text-[13px]">
              <input type="checkbox" checked={c.activa} onChange={(e) => cambiar(c.id, { activa: e.target.checked })} className="size-4 accent-teal" />
              Visible
            </label>
            <Boton onClick={() => guardar(c)}>Guardar</Boton>
            <Boton variante="peligro" onClick={() => borrar(c)} aria-label={`Borrar ${c.nombre}`}>
              <Trash2 className="size-4" />
            </Boton>
          </Tarjeta>
        ))}
      </div>
    </div>
  );
}
