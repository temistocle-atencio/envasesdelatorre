"use client";

import { RotateCcw, Search, SquarePen, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { Encabezado, EstadoTexto, Filtro, Paginacion, Tabla } from "./tabla";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

export type Proveedor = {
  id: string;
  nombre: string;
  documento: string;
  telefono: string;
  vendedor: string;
  celular_vendedor: string;
  forma_pago: "contado" | "credito";
  activo: boolean;
};

const vacio: Omit<Proveedor, "id"> = { nombre: "", documento: "", telefono: "", vendedor: "", celular_vendedor: "", forma_pago: "contado", activo: true };
const POR_PAGINA = 10;

export function useProveedores(version = 0) {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  useEffect(() => {
    supabase
      .from("proveedores")
      .select("*")
      .order("nombre")
      .then(({ data }) => setProveedores((data as Proveedor[]) ?? []));
  }, [version]);
  return proveedores;
}

export function ProveedoresPanel() {
  const [version, setVersion] = useState(0);
  const proveedores = useProveedores(version);
  const [busqueda, setBusqueda] = useState("");
  const [mostrar, setMostrar] = useState<"activos" | "inactivos" | "todos">("activos");
  const [pagina, setPagina] = useState(1);
  const [editando, setEditando] = useState<Proveedor | Omit<Proveedor, "id"> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lista = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return proveedores.filter(
      (p) =>
        (mostrar === "todos" || (mostrar === "activos") === p.activo) &&
        (!q || `${p.nombre} ${p.documento} ${p.vendedor}`.toLowerCase().includes(q)),
    );
  }, [proveedores, busqueda, mostrar]);
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));

  async function alternar(p: Proveedor) {
    const { error: err } = await supabase.from("proveedores").update({ activo: !p.activo }).eq("id", p.id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  return (
    <div>
      <Encabezado titulo="Proveedores" subtitulo="A quién le compras la mercancía" />
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Mostrar" className="w-full sm:w-[180px]">
            <select value={mostrar} onChange={(e) => setMostrar(e.target.value as typeof mostrar)} className={campo}>
              <option value="activos">Activos</option>
              <option value="inactivos">Inactivos</option>
              <option value="todos">Todos</option>
            </select>
          </Filtro>
          <div className="ml-auto flex w-full gap-2 sm:w-auto">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border-2 border-black/10 bg-white px-3 sm:w-[300px]">
              <Search className="size-4 text-body" />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, documento o vendedor"
                aria-label="Buscar proveedor"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none"
              />
            </label>
            <button type="button" onClick={() => setEditando({ ...vacio })} className="cursor-pointer rounded-[12px] bg-plum px-5 font-bold text-white hover:bg-plum-dark">
              Nuevo
            </button>
          </div>
        </div>
        {error && <div className="mt-4"><Aviso>{error}</Aviso></div>}
        <div className="mt-4">
          <Tabla
            vacio="No hay proveedores todavía"
            columnas={[{ titulo: "Item" }, { titulo: "Nombre" }, { titulo: "Documento" }, { titulo: "Teléfono" }, { titulo: "Vendedor" }, { titulo: "Celular vendedor" }, { titulo: "Forma de pago" }, { titulo: "Estado" }, { titulo: "Acciones" }]}
          >
            {lista.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA).map((p, i) => (
              <tr key={p.id}>
                <td className="text-center">{(paginaActual - 1) * POR_PAGINA + i + 1}</td>
                <td className="font-semibold">{p.nombre}</td>
                <td className="text-center">{p.documento || "—"}</td>
                <td className="text-center">{p.telefono || "—"}</td>
                <td>{p.vendedor || "—"}</td>
                <td className="text-center">{p.celular_vendedor || "—"}</td>
                <td className="text-center">{p.forma_pago === "credito" ? "Crédito" : "Contado"}</td>
                <td className="text-center"><EstadoTexto activo={p.activo} /></td>
                <td>
                  <span className="flex justify-center gap-1">
                    <button type="button" onClick={() => setEditando(p)} aria-label={`Editar ${p.nombre}`} className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-teal hover:bg-mint">
                      <SquarePen className="size-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => alternar(p)}
                      aria-label={p.activo ? `Desactivar ${p.nombre}` : `Reactivar ${p.nombre}`}
                      className={cn("flex size-8 cursor-pointer items-center justify-center rounded-[8px]", p.activo ? "text-plum hover:bg-plum-soft" : "text-leaf hover:bg-mint")}
                    >
                      {p.activo ? <Trash2 className="size-[18px]" /> : <RotateCcw className="size-[18px]" />}
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion pagina={paginaActual} total={lista.length} porPagina={POR_PAGINA} etiqueta="proveedores" alCambiar={setPagina} />
        </div>
      </Tarjeta>
      {editando && (
        <EditorProveedor
          proveedor={editando}
          alCerrar={() => setEditando(null)}
          alGuardar={() => {
            setEditando(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

export function EditorProveedor({
  proveedor,
  alCerrar,
  alGuardar,
}: {
  proveedor: Proveedor | Omit<Proveedor, "id">;
  alCerrar: () => void;
  alGuardar: (p: Proveedor) => void;
}) {
  const id = "id" in proveedor ? proveedor.id : null;
  const [p, setP] = useState(proveedor);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Omit<Proveedor, "id">, v: string) => setP((a) => ({ ...a, [k]: v }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const datos = { ...p } as Partial<Proveedor>;
    delete datos.id;
    const r = id ? await supabase.from("proveedores").update(datos).eq("id", id).select().single() : await supabase.from("proveedores").insert(datos).select().single();
    if (r.error) setError(r.error.message);
    else alGuardar(r.data as Proveedor);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={alCerrar}>
      <form onSubmit={guardar} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Proveedor" className="w-full max-w-[560px] rounded-[20px] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-bold">{id ? "Editar proveedor" : "Nuevo proveedor"}</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-[13px] font-semibold sm:col-span-2">Nombre *<input required value={p.nombre} onChange={(e) => set("nombre", e.target.value)} className={campo} /></label>
          <label className="text-[13px] font-semibold">NIT o cédula<input value={p.documento} onChange={(e) => set("documento", e.target.value)} className={campo} /></label>
          <label className="text-[13px] font-semibold">Teléfono<input value={p.telefono} onChange={(e) => set("telefono", e.target.value)} className={campo} /></label>
          <label className="text-[13px] font-semibold">Vendedor<input value={p.vendedor} onChange={(e) => set("vendedor", e.target.value)} className={campo} /></label>
          <label className="text-[13px] font-semibold">Celular del vendedor<input value={p.celular_vendedor} onChange={(e) => set("celular_vendedor", e.target.value)} className={campo} /></label>
          <label className="text-[13px] font-semibold">
            Forma de pago habitual
            <select value={p.forma_pago} onChange={(e) => set("forma_pago", e.target.value)} className={campo}>
              <option value="contado">Contado</option>
              <option value="credito">Crédito</option>
            </select>
          </label>
        </div>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <div className="mt-5 flex gap-2">
          <Boton type="submit">Guardar</Boton>
          <Boton type="button" variante="suave" onClick={alCerrar}>Cancelar</Boton>
        </div>
      </form>
    </div>
  );
}
