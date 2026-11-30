"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const MOBILE_QUERY = "(max-width: 767px)";

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

type SliderProps = {
  children: ReactNode;
  perView: { mobile: number; desktop: number };
  gap: { mobile: number; desktop: number };
  loop?: boolean;
  autoplayMs?: number;
  arrows?: { mobile: boolean; desktop: boolean };
  bullets?: { mobile: boolean; desktop: boolean };
  /** When false on desktop, slides render as a static row (no transform). */
  slideOnDesktop?: boolean;
  className?: string;
  trackClassName?: string;
  arrowClassName?: string;
  prevClassName?: string;
  nextClassName?: string;
  bulletsClassName?: string;
  bulletStyle?: "solid" | "faded";
  /** Extend the clipping box so slide shadows are not cut off. */
  bleed?: boolean;
  label: string;
};

function Chevron({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1000 1000" className="size-[50px] fill-[#62af31]">
      {dir === "prev" ? (
        <path d="M646 125C629 125 613 133 604 142L308 442C296 454 292 471 292 487 292 504 296 521 308 533L604 854C617 867 629 875 646 875 663 875 679 871 692 858 704 846 713 829 713 812 713 796 708 779 692 767L438 487 692 225C700 217 708 204 708 187 708 171 704 154 692 142 675 129 663 125 646 125Z" />
      ) : (
        <path d="M696 533C708 521 713 504 713 487 713 471 708 454 696 446L400 146C388 133 375 125 354 125 338 125 325 129 313 142 300 154 292 171 292 187 292 204 296 221 308 233L563 492 304 771C292 783 288 800 288 817 288 833 296 850 308 863 321 871 338 875 354 875 371 875 388 867 400 854L696 533Z" />
      )}
    </svg>
  );
}

export function Slider({
  children,
  perView,
  gap,
  loop = false,
  autoplayMs,
  arrows = { mobile: false, desktop: false },
  bullets = { mobile: false, desktop: false },
  slideOnDesktop = true,
  className,
  trackClassName,
  arrowClassName,
  prevClassName,
  nextClassName,
  bulletsClassName,
  bulletStyle = "faded",
  bleed = false,
  label,
}: SliderProps) {
  const slides = Children.toArray(children);
  const mobile = useIsMobile();
  const view = mobile ? perView.mobile : perView.desktop;
  const space = mobile ? gap.mobile : gap.desktop;
  const active = mobile || slideOnDesktop;
  const positions = Math.max(1, slides.length - view + 1);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = Math.min(index, positions - 1);

  const go = useCallback(
    (next: number) => {
      if (loop) setIndex(((next % positions) + positions) % positions);
      else setIndex(Math.max(0, Math.min(positions - 1, next)));
    },
    [loop, positions],
  );

  useEffect(() => {
    if (!autoplayMs || paused || positions < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % positions), autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, paused, positions]);

  const startX = useRef<number | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    startX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) {
      setPaused(true);
      go(current + (dx < 0 ? 1 : -1));
    }
  };

  const showArrows = (mobile ? arrows.mobile : arrows.desktop) && active && positions > 1;
  const showBullets = (mobile ? bullets.mobile : bullets.desktop) && active && positions > 1;
  const slideWidth = `calc((100% - ${space * (view - 1)}px) / ${view})`;
  const offset = `calc(-${current} * (${slideWidth} + ${space}px))`;

  return (
    <div
      className={cn("relative", className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => autoplayMs && setPaused(true)}
      onMouseLeave={() => autoplayMs && setPaused(false)}
    >
      <div className={cn("overflow-hidden", bleed && "-m-[8px] p-[8px]")} onPointerDown={onPointerDown} onPointerUp={onPointerUp} style={{ touchAction: "pan-y" }}>
        <div
          className={cn("flex transition-transform duration-500 ease-out", trackClassName)}
          style={{ gap: `${space}px`, transform: active ? `translateX(${offset})` : undefined }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              className="shrink-0"
              style={{ width: slideWidth }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${slides.length}`}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>
      {showArrows && (
        <>
          <button
            type="button"
            aria-label="Anterior"
            onClick={() => {
              setPaused(true);
              go(current - 1);
            }}
            disabled={!loop && current === 0}
            className={cn("absolute top-1/2 z-10 -translate-y-1/2 cursor-pointer disabled:opacity-50", arrowClassName, prevClassName)}
          >
            <Chevron dir="prev" />
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            onClick={() => {
              setPaused(true);
              go(current + 1);
            }}
            disabled={!loop && current === positions - 1}
            className={cn("absolute top-1/2 z-10 -translate-y-1/2 cursor-pointer disabled:opacity-50", arrowClassName, nextClassName)}
          >
            <Chevron dir="next" />
          </button>
        </>
      )}
      {showBullets && (
        <div className={cn("flex justify-center", bulletsClassName)}>
          {Array.from({ length: positions }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ir a la posición ${i + 1}`}
              aria-current={i === current}
              onClick={() => go(i)}
              className={cn(
                "size-3 cursor-pointer rounded-full transition-colors",
                bulletStyle === "faded"
                  ? i === current
                    ? "bg-[#188436]"
                    : "bg-[rgba(98,175,49,0.4)]"
                  : i === current
                    ? "bg-[#188436]"
                    : "bg-[#188436] opacity-30",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
