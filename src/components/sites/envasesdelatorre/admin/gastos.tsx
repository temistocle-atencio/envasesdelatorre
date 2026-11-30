"use client";

import { Ban, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { formatoPesos, METODOS_PAGO } from "@/lib/tienda";
import { useProveedores } from "./proveedores";
import { descargarCSV, Encabezado, fechaCorta, Filtro, hoyBogota, Paginacion, Tabla } from "./tabla";
import { Aviso, Boton, campo, Tarjeta } from "./ui";

type CategoriaGasto = { id: string; nombre: string; activa: boolean };
type Gasto = {
  numero: number;
  descripcion: string;
  valor: number;
  fecha: string;
  forma: "contado" | "credito";
  anulado: boolean;
  motivo_anulacion: string;
  gasto_categorias: { nombre: string } | null;
  proveedores: { nombre: string } | null;
};

function useCategoriasGasto(version = 0) {
  const [categorias, setCategorias] = useState<CategoriaGasto[]>([]);
  useEffect(() => {
    supabase
      .from("gasto_categorias")
      .select("*")
      .order("nombre")
      .then(({ data }) => setCategorias((data as CategoriaGasto[]) ?? []));
  }, [version]);
  return categorias;
}

const POR_PAGINA = 10;

export function GastosPanel() {
  const categorias = useCategoriasGasto();
  const proveedores = useProveedores();
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [desde, setDesde] = useState(() => hoyBogota().slice(0, 8) + "01");
  const [hasta, setHasta] = useState(hoyBogota());
  const [filtroCat, setFiltroCat] = useState("");
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [version, setVersion] = useState(0);
  const [nuevo, setNuevo] = useState(false);
  const [anulando, setAnulando] = useState<Gasto | null>(null);

  useEffect(() => {
    let q = supabase
      .from("gastos")
      .select("numero, descripcion, valor, fecha, forma, anulado, motivo_anulacion, gasto_categorias(nombre), proveedores(nombre)")
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .order("fecha", { ascending: false })
      .order("numero", { ascending: false });
    if (filtroCat) q = q.eq("categoria_id", filtroCat);
    q.then(({ data }) => setGastos((data as unknown as Gasto[]) ?? []));
  }, [desde, hasta, filtroCat, version]);

  const lista = gastos.filter((g) => !buscar.trim() || `${g.numero} ${g.descripcion} ${g.proveedores?.nombre ?? ""}`.toLowerCase().includes(buscar.trim().toLowerCase()));
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const total = lista.filter((g) => !g.anulado).reduce((s, g) => s + g.valor, 0);

  return (
    <div>
      <Encabezado titulo="Historial de gastos" subtitulo={`TOTAL GASTOS del periodo (sin anulados): ${formatoPesos(total)}`}>
        <div className="flex gap-2">
          <Boton
            variante="secundario"
            onClick={() =>
              descargarCSV("gastos.csv", [
                ["No.", "Fecha", "Categoría", "Descripción", "Proveedor", "Forma", "Valor", "Estado"],
                ...lista.map((g) => [g.numero, g.fecha, g.gasto_categorias?.nombre ?? "", g.descripcion, g.proveedores?.nombre ?? "", g.forma, g.valor, g.anulado ? "ANULADO" : "Activo"]),
              ])
            }
          >
            Exportar a Excel
          </Boton>
          <Boton onClick={() => setNuevo(true)}>
            <Plus className="size-4" />
            Agregar nuevo gasto
          </Boton>
        </div>
      </Encabezado>
      <Tarjeta className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <Filtro etiqueta="Fecha inicial"><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={campo} /></Filtro>
          <Filtro etiqueta="Fecha final"><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} /></Filtro>
          <Filtro etiqueta="Categoría" className="w-full sm:w-[200px]">
            <select value={filtroCat} onChange={(e) => setFiltroCat(e.target.value)} className={campo}>
              <option value="">Todas</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Filtro>
          <label className="ml-auto flex w-full items-center gap-2 rounded-[12px] border-2 border-black/10 px-3 sm:w-[260px]">
            <Search className="size-4 text-body" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar gasto" aria-label="Buscar gasto" className="min-w-0 flex-1 bg-transparent py-2.5 text-[14px] outline-none" />
          </label>
        </div>
        <div className="mt-4">
          <Tabla
            vacio="No hay gastos en esas fechas"
            columnas={[{ titulo: "Item" }, { titulo: "No." }, { titulo: "Fecha gasto" }, { titulo: "Categoría" }, { titulo: "Descripción", className: "min-w-[200px]" }, { titulo: "Proveedor" }, { titulo: "Forma" }, { titulo: "Valor" }, { titulo: "Acción" }]}
          >
            {lista.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA).map((g, i) => (
              <tr key={g.numero} className={cn(g.anulado && "text-body")}>
                <td className="text-center">{(paginaActual - 1) * POR_PAGINA + i + 1}</td>
                <td className="text-center font-semibold">{g.numero}</td>
                <td className="text-center">{fechaCorta(g.fecha)}</td>
                <td className="text-center">{g.gasto_categorias?.nombre ?? "—"}</td>
                <td>
                  {g.descripcion}
                  {g.anulado && <span className="block text-[12px] font-semibold text-plum">ANULADO · {g.motivo_anulacion}</span>}
                </td>
                <td>{g.proveedores?.nombre ?? "—"}</td>
                <td className="text-center">{g.forma === "credito" ? "CRÉDITO" : "CONTADO"}</td>
                <td className={cn("text-right font-semibold", g.anulado && "line-through")}>{formatoPesos(g.valor)}</td>
                <td className="text-center">
                  {!g.anulado && (
                    <button type="button" onClick={() => setAnulando(g)} aria-label={`Anular gasto ${g.numero}`} title="Anular el gasto" className="cursor-pointer text-plum">
                      <Ban className="size-[18px]" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion pagina={paginaActual} total={lista.length} porPagina={POR_PAGINA} etiqueta="gastos" alCambiar={setPagina} />
        </div>
      </Tarjeta>
      {nuevo && (
        <NuevoGasto
          categorias={categorias.filter((c) => c.activa)}
          proveedores={proveedores.filter((p) => p.activo)}
          alCerrar={() => setNuevo(false)}
          alGuardar={() => {
            setNuevo(false);
            setVersion((v) => v + 1);
          }}
        />
      )}
      {anulando && <AnularGasto gasto={anulando} alCerrar={() => setAnulando(null)} alGuardar={() => { setAnulando(null); setVersion((v) => v + 1); }} />}
    </div>
  );
}

function NuevoGasto({
  categorias,
  proveedores,
  alCerrar,
  alGuardar,
}: {
  categorias: CategoriaGasto[];
  proveedores: { id: string; nombre: string }[];
  alCerrar: () => void;
  alGuardar: () => void;
}) {
  const [forma, setForma] = useState<"contado" | "credito">("contado");
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const datos = Object.fromEntries(f.entries());
    const { error: err } = await supabase.rpc("registrar_gasto", { datos: { ...datos, forma } });
    if (err) setError(err.message);
    else alGuardar();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={alCerrar}>
      <form onSubmit={guardar} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Agregar nuevo gasto" className="w-full max-w-[560px] rounded-[20px] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-bold">Agregar nuevo gasto</h2>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="cursor-pointer"><X className="size-5" /></button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-[13px] font-semibold sm:col-span-2">
            Descripción del gasto *
            <input name="descripcion" required minLength={3} placeholder="Ej. Arriendo del local de noviembre" className={campo} />
          </label>
          <label className="text-[13px] font-semibold">
            Categoría
            <select name="categoria_id" className={campo}>
              <option value="">Sin categoría</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-semibold">
            Proveedor
            <select name="proveedor_id" className={campo}>
              <option value="">Sin proveedor</option>
              {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-semibold">Valor *<input name="valor" type="number" min={1} required placeholder="Ej. 5000" className={campo} /></label>
          <label className="text-[13px] font-semibold">Fecha del gasto<input name="fecha" type="date" defaultValue={hoyBogota()} className={campo} /></label>
          <div className="grid grid-cols-2 gap-2 sm:col-span-2">
            {(["contado", "credito"] as const).map((f) => (
              <button key={f} type="button" onClick={() => setForma(f)} className={cn("cursor-pointer rounded-[12px] border-2 py-2.5 text-[14px] font-bold", forma === f ? "border-teal bg-mint text-teal" : "border-black/10")}>
                {f === "contado" ? "CONTADO" : "CRÉDITO"}
              </button>
            ))}
          </div>
          {forma === "contado" ? (
            <label className="text-[13px] font-semibold sm:col-span-2">
              Método de pago
              <select name="metodo" className={campo}>{METODOS_PAGO.map((m) => <option key={m}>{m}</option>)}</select>
            </label>
          ) : (
            <label className="text-[13px] font-semibold sm:col-span-2">Fecha para pagar<input name="vence" type="date" className={campo} /></label>
          )}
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

function AnularGasto({ gasto, alCerrar, alGuardar }: { gasto: Gasto; alCerrar: () => void; alGuardar: () => void }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function anular() {
    const { error: err } = await supabase.rpc("anular_gasto", { p_numero: gasto.numero, p_motivo: motivo });
    if (err) setError(err.message);
    else alGuardar();
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={alCerrar}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Anular gasto" className="w-full max-w-[440px] rounded-[20px] bg-white p-6">
        <h2 className="text-[19px] font-bold">Anular el gasto No. {gasto.numero}</h2>
        <p className="mt-1 text-[14px] text-body">{gasto.descripcion} · {formatoPesos(gasto.valor)}. Sus pagos también se anulan.</p>
        <label className="mt-4 block text-[13px] font-semibold">
          Motivo
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. Se registró dos veces" className={campo} />
        </label>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <div className="mt-5 flex gap-2">
          <Boton variante="peligro" onClick={anular} disabled={motivo.trim().length < 3}>Anular</Boton>
          <Boton variante="suave" onClick={alCerrar}>Cancelar</Boton>
        </div>
      </div>
    </div>
  );
}

export function CategoriasGastoPanel() {
  const [version, setVersion] = useState(0);
  const categorias = useCategoriasGasto(version);
  const [nueva, setNueva] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    const { error: err } = await supabase.from("gasto_categorias").insert({ nombre: nueva.trim() });
    if (err) setError(err.code === "23505" ? "Ya existe esa categoría." : err.message);
    else {
      setNueva("");
      setVersion((v) => v + 1);
    }
  }
  async function cambiar(c: CategoriaGasto, cambios: Partial<CategoriaGasto>) {
    const { error: err } = await supabase.from("gasto_categorias").update(cambios).eq("id", c.id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }
  async function borrar(c: CategoriaGasto) {
    if (!window.confirm(`¿Borrar la categoría "${c.nombre}"? Sus gastos quedan sin categoría.`)) return;
    const { error: err } = await supabase.from("gasto_categorias").delete().eq("id", c.id);
    if (err) setError(err.message);
    else setVersion((v) => v + 1);
  }

  return (
    <div className="max-w-[720px]">
      <Encabezado titulo="Categorías de gastos" subtitulo="Para agrupar los gastos (arriendo, servicios, nómina…)" />
      <Tarjeta>
        <form onSubmit={crear} className="flex gap-2">
          <input value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Nueva categoría" aria-label="Nueva categoría de gasto" className={cn(campo, "mt-0")} />
          <Boton type="submit" disabled={nueva.trim().length < 2}><Plus className="size-4" />Agregar</Boton>
        </form>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <div className="mt-4">
          <Tabla columnas={[{ titulo: "Item" }, { titulo: "Nombre" }, { titulo: "Estado" }, { titulo: "Acción" }]}>
            {categorias.map((c, i) => (
              <tr key={c.id}>
                <td className="text-center">{i + 1}</td>
                <td>{c.nombre}</td>
                <td className="text-center">
                  <button type="button" onClick={() => cambiar(c, { activa: !c.activa })} className={cn("cursor-pointer font-semibold", c.activa ? "text-leaf" : "text-plum")}>
                    {c.activa ? "Activa" : "Inactiva"}
                  </button>
                </td>
                <td className="text-center">
                  <button type="button" onClick={() => borrar(c)} aria-label={`Borrar ${c.nombre}`} className="cursor-pointer text-plum"><Trash2 className="size-[18px]" /></button>
                </td>
              </tr>
            ))}
          </Tabla>
        </div>
      </Tarjeta>
    </div>
  );
}
