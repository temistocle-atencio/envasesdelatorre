"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ASSET, address, brand, whatsappHref } from "./data";

export function FloatingWidgets() {
  const [open, setOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggle = () => setOpen((o) => !o);

  return (
    <>
      <div
        aria-hidden={!open}
        className={cn(
          "fixed right-[10px] z-[9999] w-[90%] rounded-[16px] bg-white transition-all duration-200 ease-in md:right-[20px] md:w-[382px]",
          open ? "bottom-[125px] opacity-100 md:bottom-[140px]" : "pointer-events-none bottom-[60px] -z-10 opacity-0 md:bottom-[75px]",
        )}
      >
        <div className="rounded-t-[16px] bg-[#188436] p-[20px] text-[14px] leading-[18px] font-semibold text-white">
          <p className="mb-[20px]">¡Bienvenidos a nuestra tienda de envases!</p>
          <p className="mb-[20px]">Recibe asesoría personalizada para tu compra o resuelve tus dudas vía WhatsApp.</p>
          <p className="font-normal">Visítanos en {address}.</p>
        </div>
        <a
          href={whatsappHref}
          target="_blank"
          rel="nofollow noopener"
          tabIndex={open ? 0 : -1}
          className="mx-auto my-[20px] flex w-fit flex-col items-center text-[14px] leading-[22.4px] font-semibold text-[#333]"
        >
          <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[58px] w-auto" />
          <span className="mt-[4px]">Chatear con asesora</span>
        </a>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? "Cerrar chat de WhatsApp" : "Abrir chat de WhatsApp"}
        className="fixed right-[10px] bottom-[60px] z-[9999] size-[60px] cursor-pointer rounded-full bg-[#25d366] p-[10px] md:right-[20px] md:bottom-[75px]"
      >
        {open ? (
          <svg viewBox="0 0 640 640" fill="#fff" aria-hidden="true" className="size-[40px]">
            <path d="M183.1 137.4C170.6 124.9 150.3 124.9 137.8 137.4C125.3 149.9 125.3 170.2 137.8 182.7L275.2 320L137.9 457.4C125.4 469.9 125.4 490.2 137.9 502.7C150.4 515.2 170.7 515.2 183.2 502.7L320.5 365.3L457.9 502.6C470.4 515.1 490.7 515.1 503.2 502.6C515.7 490.1 515.7 469.8 503.2 457.3L365.8 320L503.1 182.6C515.6 170.1 515.6 149.8 503.1 137.3C490.6 124.8 470.3 124.8 457.8 137.3L320.5 274.7L183.1 137.4z" />
          </svg>
        ) : (
          <svg viewBox="0 0 640 640" fill="#fff" aria-hidden="true" className="size-[40px]">
            <path d="M476.9 161.1C435 119.1 379.2 96 319.9 96C197.5 96 97.9 195.6 97.9 318C97.9 357.1 108.1 395.3 127.5 429L96 544L213.7 513.1C246.1 530.8 282.6 540.1 319.8 540.1L319.9 540.1C442.2 540.1 544 440.5 544 318.1C544 258.8 518.8 203.1 476.9 161.1zM319.9 502.7C286.7 502.7 254.2 493.8 225.9 477L219.2 473L149.4 491.3L168 423.2L163.6 416.2C145.1 386.8 135.4 352.9 135.4 318C135.4 216.3 218.2 133.5 320 133.5C369.3 133.5 415.6 152.7 450.4 187.6C485.2 222.5 506.6 268.8 506.5 318.1C506.5 419.9 421.6 502.7 319.9 502.7zM421.1 364.5C415.6 361.7 388.3 348.3 383.2 346.5C378.1 344.6 374.4 343.7 370.7 349.3C367 354.9 356.4 367.3 353.1 371.1C349.9 374.8 346.6 375.3 341.1 372.5C308.5 356.2 287.1 343.4 265.6 306.5C259.9 296.7 271.3 297.4 281.9 276.2C283.7 272.5 282.8 269.3 281.4 266.5C280 263.7 268.9 236.4 264.3 225.3C259.8 214.5 255.2 216 251.8 215.8C248.6 215.6 244.9 215.6 241.2 215.6C237.5 215.6 231.5 217 226.4 222.5C221.3 228.1 207 241.5 207 268.8C207 296.1 226.9 322.5 229.6 326.2C232.4 329.9 268.7 385.9 324.4 410C359.6 425.2 373.4 426.5 391 423.9C401.7 422.3 423.8 410.5 428.4 397.5C433 384.5 433 373.4 431.6 371.1C430.3 368.6 426.6 367.2 421.1 364.5z" />
          </svg>
        )}
      </button>
      <button
        type="button"
        aria-label="Volver arriba"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className={cn(
          "fixed right-[20px] bottom-[20px] z-[9998] hidden size-[50px] cursor-pointer items-center justify-center rounded-full bg-white text-[#333] shadow-[0_0_5px_rgba(0,0,0,0.17)] transition-opacity md:flex",
          showTop ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <path d="M5 15l7-7 7 7" />
        </svg>
      </button>
    </>
  );
}
