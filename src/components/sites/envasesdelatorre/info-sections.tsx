"use client";

import Image from "next/image";
import { Clock, HeartHandshake, MapPin, PackageCheck, Sparkles, Store } from "lucide-react";
import { enlaceWhatsApp, useAjustes } from "@/lib/tienda";
import { ASSET, address, brand, mapsEmbed, mapsHref, steps } from "./data";
import { WhatsAppIcon } from "./whatsapp-icon";

const stepIcons = [PackageCheck, WhatsAppIcon, Store];

export function HowToBuy() {
  const whatsappHref = enlaceWhatsApp(useAjustes());
  return (
    <section id="como-comprar" aria-labelledby="titulo-comprar" className="mt-20 scroll-mt-20 bg-mint py-16 lg:mt-24 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-5">
        <h2 id="titulo-comprar" className="text-center text-[26px] font-bold text-ink sm:text-[30px]">
          ¿Cómo comprar?
        </h2>
        <p className="mx-auto mt-2 max-w-[520px] text-center text-[15px] text-body">Es muy fácil, en tres pasos.</p>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => {
            const Icon = stepIcons[i];
            return (
              <li key={s.title} className="relative rounded-[22px] bg-white p-7 shadow-[0_6px_20px_rgba(31,99,99,0.07)]">
                <span className="absolute top-6 right-6 text-[44px] leading-none font-extrabold text-mint">{i + 1}</span>
                <span className="flex size-14 items-center justify-center rounded-full bg-teal text-white">
                  <Icon className="size-7" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-[19px] font-bold text-ink">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-body">{s.text}</p>
              </li>
            );
          })}
        </ol>
        <div className="mt-10 text-center">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-full bg-plum px-7 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-plum-dark"
          >
            <WhatsAppIcon className="size-5" />
            Escríbenos ahora
          </a>
        </div>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="nosotros" aria-labelledby="titulo-nosotros" className="mx-auto max-w-[1200px] scroll-mt-20 px-5 py-16 lg:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="flex justify-center">
          <div className="relative flex aspect-square w-full max-w-[380px] items-center justify-center rounded-full bg-gradient-to-br from-plum-soft to-mint">
            <span className="rounded-[28px] bg-white px-10 py-8 shadow-[0_10px_30px_rgba(122,61,92,0.1)]">
              <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[96px] w-auto" />
            </span>
          </div>
        </div>
        <div>
          <p className="text-[14px] font-semibold tracking-wide text-teal-light uppercase">Nosotros</p>
          <h2 id="titulo-nosotros" className="mt-2 text-[26px] font-bold text-ink sm:text-[34px]">
            Tu tienda de envases en Riohacha
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-body">
            En {brand.name} te ayudamos a encontrar el envase perfecto para tu emprendimiento: perfumes, cremas, aceites, esencias y mucho más. Atendemos a
            emprendedores, tiendas y a cualquier persona que necesite envasar sus productos.
          </p>
          <p className="mt-3 text-[16px] leading-relaxed text-body">Fundada el {brand.founded}.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            <li className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-plum-soft text-plum">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <span className="text-[15px] text-ink">
                <b className="block">Variedad</b>
                Perfumería, cosméticos y más.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-teal">
                <HeartHandshake className="size-5" aria-hidden="true" />
              </span>
              <span className="text-[15px] text-ink">
                <b className="block">Asesoría</b>
                Te ayudamos a elegir.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Visit() {
  const ajustes = useAjustes();
  const whatsappHref = enlaceWhatsApp(ajustes);
  const schedule = (ajustes.horario || "").split("\n").filter(Boolean);
  return (
    <section id="visitanos" aria-labelledby="titulo-visitanos" className="mx-auto max-w-[1200px] scroll-mt-20 px-5 pb-20">
      <div className="grid overflow-hidden rounded-[28px] bg-white shadow-[0_10px_30px_rgba(42,42,42,0.08)] lg:grid-cols-[1fr_1.3fr]">
        <div className="bg-teal p-8 text-white sm:p-10">
          <h2 id="titulo-visitanos" className="text-[26px] font-bold sm:text-[30px]">
            Visítanos
          </h2>
          <ul className="mt-6 space-y-5 text-[16px]">
            <li className="flex gap-3">
              <MapPin className="mt-[2px] size-5 shrink-0" aria-hidden="true" />
              <span>
                {address}
                <a href={mapsHref} target="_blank" rel="noopener" className="mt-1 block text-[14px] font-semibold text-mint underline">
                  Abrir en Google Maps
                </a>
              </span>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-[2px] size-5 shrink-0" aria-hidden="true" />
              {schedule.length ? (
                <span>
                  {schedule.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              ) : (
                <span>Escríbenos por WhatsApp para confirmar nuestro horario de atención.</span>
              )}
            </li>
          </ul>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-teal transition-colors hover:bg-mint"
          >
            <WhatsAppIcon className="size-[18px]" />
            Escribir por WhatsApp
          </a>
        </div>
        <iframe
          title={`Mapa: ${address}`}
          src={mapsEmbed}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[320px] w-full border-0 lg:h-full lg:min-h-[380px]"
        />
      </div>
    </section>
  );
}
