"use client";

import Image from "next/image";
import { Leaf, MessageCircle, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
import { address, categories, formatPrice, products, whatsappHref, type CategoryId } from "./data";

const tileColors = ["bg-plum-soft text-plum", "bg-mint text-teal", "bg-mint text-teal", "bg-plum-soft text-plum"];

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function Shop() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | null>(null);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return products.filter((p) => {
      if (category && p.category !== category) return false;
      if (!q) return true;
      const label = categories.find((c) => c.id === p.category)?.label ?? "";
      return normalize(`${p.name} ${p.detail} ${label}`).includes(q);
    });
  }, [query, category]);

  const goToCatalog = () => document.getElementById("productos")?.scrollIntoView({ behavior: "smooth" });

  const pickCategory = (id: CategoryId) => {
    setCategory((c) => (c === id ? null : id));
    goToCatalog();
  };

  return (
    <>
      {/* Portada */}
      <section id="inicio" className="relative overflow-hidden bg-gradient-to-br from-plum-soft via-white to-mint">
        <Leaf aria-hidden="true" className="absolute -top-6 -left-8 size-40 rotate-[-30deg] text-leaf/15" />
        <Leaf aria-hidden="true" className="absolute right-[-30px] bottom-[-20px] size-56 rotate-[25deg] text-teal/10" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-12 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-teal shadow-sm">
              <Leaf className="size-4 text-leaf" aria-hidden="true" />
              Tienda de envases en Riohacha
            </p>
            <h1 className="mt-6 text-[38px] leading-[1.08] font-extrabold text-ink sm:text-[52px] lg:text-[60px]">
              Encuentra el envase <span className="text-plum">ideal</span> para tu producto
            </h1>
            <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-body sm:text-[18px]">
              Envases para perfumería, cosméticos y mucho más. Te asesoramos para que tu producto luzca como se merece.
            </p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                goToCatalog();
              }}
              className="mt-8 flex max-w-[560px] items-center rounded-full bg-white p-2 shadow-[0_8px_24px_rgba(122,61,92,0.12)]"
            >
              <Search className="ml-4 size-5 shrink-0 text-body" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar envases"
                placeholder="¿Qué envase buscas? Ej: gotero, roll-on…"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[15px] text-ink outline-none placeholder:text-body/70"
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-full bg-teal px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-teal-dark sm:px-6"
              >
                Buscar
              </button>
            </form>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-full bg-plum px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-plum-dark"
              >
                <MessageCircle className="size-[18px]" aria-hidden="true" />
                Hacer un pedido
              </a>
              <a
                href="#visitanos"
                className="inline-flex items-center rounded-full border-2 border-teal px-6 py-[10px] text-[15px] font-semibold text-teal transition-colors hover:bg-teal hover:text-white"
              >
                Cómo llegar
              </a>
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto hidden w-full max-w-[440px] grid-cols-2 gap-4 sm:grid">
            {categories.slice(0, 4).map((c, i) => (
              <div
                key={c.id}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-3 rounded-[28px] shadow-[0_10px_30px_rgba(31,99,99,0.08)]",
                  tileColors[i],
                  i % 2 === 1 && "translate-y-8",
                )}
              >
                <CategoryIcon id={c.id} className="size-14" strokeWidth={1.4} />
                <span className="text-[15px] font-semibold">{c.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categorías */}
      <section aria-labelledby="titulo-categorias" className="mx-auto max-w-[1200px] px-5 pt-16 lg:pt-20">
        <h2 id="titulo-categorias" className="text-[26px] font-bold text-ink sm:text-[30px]">
          Compra por categoría
        </h2>
        <ul className="-mx-5 mt-6 flex gap-3 overflow-x-auto px-5 pt-1 pb-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-7">
          {categories.map((c) => {
            const active = category === c.id;
            return (
              <li key={c.id} className="w-[128px] shrink-0 sm:w-auto">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickCategory(c.id)}
                  className={cn(
                    "group flex h-full w-full cursor-pointer flex-col items-center gap-3 rounded-[22px] border-2 bg-white px-3 py-6 text-center transition-all hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(42,42,42,0.08)]",
                    active ? "border-plum" : "border-transparent shadow-[0_4px_14px_rgba(42,42,42,0.06)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-16 items-center justify-center rounded-full transition-colors",
                      active ? "bg-plum text-white" : "bg-plum-soft text-plum group-hover:bg-plum group-hover:text-white",
                    )}
                  >
                    <CategoryIcon id={c.id} className="size-7" strokeWidth={1.6} />
                  </span>
                  <span className="text-[15px] leading-tight font-semibold text-ink">{c.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Catálogo */}
      <section id="productos" aria-labelledby="titulo-productos" className="mx-auto max-w-[1200px] scroll-mt-24 px-5 pt-16 lg:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="titulo-productos" className="text-[26px] font-bold text-ink sm:text-[30px]">
              Nuestros productos
            </h2>
            <p className="mt-1 text-[15px] text-body">Pregúntanos por medidas, colores y cantidades disponibles.</p>
          </div>
          {(category || query) && (
            <button
              type="button"
              onClick={() => {
                setCategory(null);
                setQuery("");
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-mint px-4 py-2 text-[14px] font-semibold text-teal hover:bg-teal hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
              Quitar filtros
            </button>
          )}
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setCategory(null)}
            className={cn(
              "shrink-0 cursor-pointer rounded-full px-4 py-2 text-[14px] font-semibold transition-colors",
              category === null ? "bg-teal text-white" : "bg-mint text-teal hover:bg-teal/15",
            )}
          >
            Todos
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full px-4 py-2 text-[14px] font-semibold transition-colors",
                category === c.id ? "bg-teal text-white" : "bg-mint text-teal hover:bg-teal/15",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="mt-8 rounded-[22px] bg-plum-soft px-6 py-12 text-center">
            <p className="text-[17px] font-semibold text-ink">No encontramos ese envase en el catálogo.</p>
            <p className="mt-2 text-body">Escríbenos y te decimos si lo tenemos disponible.</p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-plum px-6 py-3 font-semibold text-white hover:bg-plum-dark"
            >
              <MessageCircle className="size-[18px]" aria-hidden="true" />
              Preguntar por WhatsApp
            </a>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {visible.map((p, i) => {
              const label = categories.find((c) => c.id === p.category)?.label;
              return (
                <li key={p.id} className="flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_6px_20px_rgba(42,42,42,0.07)]">
                  <div
                    className={cn(
                      "relative flex aspect-[4/3] items-center justify-center",
                      i % 2 === 0 ? "bg-gradient-to-br from-plum-soft to-white text-plum" : "bg-gradient-to-br from-mint to-white text-teal",
                    )}
                  >
                    {p.image ? (
                      <Image src={p.image} alt={p.name} fill sizes="(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 280px" className="object-cover" />
                    ) : (
                      <CategoryIcon id={p.category} className="size-14 opacity-70 sm:size-20" strokeWidth={1.2} />
                    )}
                    {p.soldOut && (
                      <span className="absolute top-3 left-3 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-white">Agotado</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3 sm:p-5">
                    <p className="text-[12px] font-semibold tracking-wide text-teal-light uppercase">{label}</p>
                    <h3 className="mt-1 text-[15px] leading-snug font-bold text-ink sm:text-[17px]">{p.name}</h3>
                    <p className="mt-1 text-[13px] text-body sm:text-[14px]">{p.detail}</p>
                    <p className="mt-auto pt-3 text-[16px] font-bold text-plum sm:text-[18px]">{p.price ? formatPrice(p.price) : "Consultar precio"}</p>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener"
                      aria-label={`Pedir ${p.name} por WhatsApp`}
                      className="mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-teal py-[10px] text-[13px] font-semibold text-white transition-colors hover:bg-teal-dark sm:mt-4 sm:py-3 sm:text-[14px]"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                      <span className="sm:hidden">Pedir</span>
                      <span className="hidden sm:inline">Pedir por WhatsApp</span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-6 text-center text-[14px] text-body">
          ¿No ves lo que necesitas? Tenemos más referencias en la tienda: {address}.
        </p>
      </section>
    </>
  );
}
