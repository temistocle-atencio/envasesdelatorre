import Image from "next/image";
import { ASSET, address, banners, categories, featuredSlides, interest, products, tiendaHref, whatsappHref } from "./data";
import { ProductCard } from "./product-card";
import { Slider } from "./slider";

export function Hero() {
  return (
    <section id="inicio" className="relative scroll-mt-[87px]">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[533px] bg-cover bg-center md:h-[560px]"
        style={{ backgroundImage: `url(${ASSET}/banner-home.webp)` }}
      />
      <div className="relative mx-auto px-[20px] pt-[50px] md:max-w-[1036px] md:pt-[70px]">
        <h1 className="text-[33px] leading-[33px] font-extrabold tracking-[-0.6px] md:tracking-normal text-[#188436] md:text-[60px] md:leading-[60px]">
          Encuentra el envase ideal para tu producto
        </h1>
        <p className="mt-[20px] text-[18px] leading-[28.8px] font-medium text-[#44533f]">
          Envases para perfumería, cosméticos y más. Visítanos en {address}.
        </p>
        <form
          role="search"
          method="get"
          action={whatsappHref}
          target="_blank"
          autoComplete="off"
          className="mt-[20px] flex h-[63px] rounded-[8px] bg-white shadow-[0_3px_6px_rgba(0,0,0,0.16)]"
        >
          <input
            type="text"
            name="text"
            required
            aria-label="Buscar productos"
            placeholder="Escribe aquí lo que deseas buscar"
            className="min-w-0 flex-1 rounded-l-[8px] bg-white px-[15px] text-[16px] text-[#333] outline-none placeholder:text-[#777]"
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="flex size-[63px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] bg-[#62af31] text-white transition-colors hover:bg-[#559a2a]"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[24px]" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="10.5" cy="10.5" r="7" />
              <path d="M16 16l5 5" strokeLinecap="round" />
            </svg>
          </button>
        </form>
      </div>
      <div className="relative mx-auto mt-[60px] px-[20px] md:mt-[80px] md:max-w-[1249px] md:px-0 min-[1290px]:max-w-[1249px]">
        <p className="text-[18px] leading-[18px] font-bold text-[#1a1a1a] md:text-[22px] md:leading-[22px]">
          Encuentra productos por categorías
        </p>
        <Slider
          label="Categorías"
          perView={{ mobile: 2, desktop: 7 }}
          gap={{ mobile: 11, desktop: 13 }}
          slideOnDesktop={false}
          bleed
          bullets={{ mobile: true, desktop: false }}
          bulletStyle="solid"
          className="mt-[20px]"
          bulletsClassName="mt-[32px] gap-[12px]"
        >
          {categories.map((c) => (
            <a
              key={c.label}
              href={c.href}
              target="_blank"
              rel="noopener"
              className="group flex h-[208px] flex-col items-center justify-center gap-[26px] rounded-[24px] bg-white px-[18px] text-center shadow-[0_3px_6px_rgba(0,0,0,0.29)] md:px-0"
            >
              <Image src={`${ASSET}/${c.icon}`} alt="" width={c.w} height={c.h} unoptimized className="transition-transform duration-300 group-hover:scale-110" />
              <span className="text-[16px] leading-[19.2px] font-bold text-[#1a1a1a] md:text-[18px] md:leading-[21.6px]">{c.label}</span>
            </a>
          ))}
        </Slider>
      </div>
    </section>
  );
}

export function MostSearched() {
  return (
    <section className="mx-auto mt-[47px] px-[19px] md:mt-[78px] md:max-w-[1162px] md:px-0">
      <h2 className="text-[32px] leading-[32px] font-bold text-[#188436] md:text-center md:text-[36px] md:leading-[36px]">
        Los más buscados
      </h2>
      <div className="mt-[19px] grid gap-[20px] md:grid-cols-2 md:gap-x-[18px]">
        {banners.map((b) => (
          <a
            key={b.label}
            href={b.href}
            target="_blank"
            rel="noopener"
            className="group relative flex h-[123px] items-center overflow-hidden rounded-[20px] shadow-[0_3px_6px_rgba(0,0,0,0.16)] md:h-[188px]"
          >
            <Image
              src={`${ASSET}/${b.image}`}
              alt={b.label}
              fill
              sizes="(max-width: 767px) 353px, 572px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <h3 className="relative pl-[30px] text-[18px] leading-[25.2px] font-bold text-black md:pt-[60px] md:pl-[56px] md:text-[24px] md:leading-[33.6px]">
              {b.label}
            </h3>
          </a>
        ))}
      </div>
    </section>
  );
}

export function Featured() {
  return (
    <section className="mt-[81px]" aria-label="Destacado del mes">
      <Slider
        label="Destacado del mes"
        perView={{ mobile: 1, desktop: 1 }}
        gap={{ mobile: 10, desktop: 10 }}
        loop
        autoplayMs={5000}
        arrows={{ mobile: true, desktop: true }}
        prevClassName="left-0"
        nextClassName="right-0"
      >
        {featuredSlides.map((s) => (
          <div
            key={s.image}
            role="img"
            aria-label={s.alt}
            className="relative h-[200px] bg-[length:100%_100%] bg-center md:h-[400px] lg:h-[900px]"
            style={{ backgroundImage: `url(${ASSET}/${s.image})` }}
          >
            <div className="absolute top-0 left-[28px] hidden h-[140px] w-[269px] items-center justify-center rounded-b-[20px] bg-[#e5f9ee] md:flex">
              <a
                href={tiendaHref}
                target="_blank"
                rel="noopener"
                className="flex h-[40px] w-[181px] items-center justify-center rounded-[23px] border-2 border-[#511d00] text-[16px] leading-[16px] font-semibold text-[#511d00] transition-colors hover:bg-[#511d00] hover:text-white"
              >
                Destacado del mes
              </a>
            </div>
          </div>
        ))}
      </Slider>
    </section>
  );
}

export function BestSellers() {
  return (
    <section id="productos" className="mx-auto mt-[80px] scroll-mt-[100px] px-[20px] md:max-w-[1249px] md:px-0 min-[1290px]:overflow-visible">
      <h3 className="text-[28px] leading-[28px] font-bold text-[#188436] md:text-[40px] md:leading-[40px]">Los más vendidos</h3>
      <Slider
        label="Los más vendidos"
        perView={{ mobile: 1, desktop: 3 }}
        gap={{ mobile: 20, desktop: 20 }}
        arrows={{ mobile: false, desktop: true }}
        bleed
        bullets={{ mobile: true, desktop: true }}
        className="mt-[20px] md:mt-[20px]"
        prevClassName="-left-[46px]"
        nextClassName="-right-[46px]"
        bulletsClassName="mt-[50px] gap-[28px]"
      >
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </Slider>
    </section>
  );
}

export function Interest() {
  return (
    <section className="mt-[50px] bg-[rgba(24,132,54,0.03)] pt-[50px] pb-[50px]">
      <div className="mx-auto px-[20px] md:max-w-[690px]">
        <h4 className="text-center text-[28px] leading-[28px] font-bold text-[#188436] md:text-[32px] md:leading-[32px]">
          Te puede interesar
        </h4>
        <div className="md:hidden">
          <Slider
            label="Te puede interesar"
            perView={{ mobile: 2, desktop: 2 }}
            gap={{ mobile: 0, desktop: 0 }}
            bullets={{ mobile: true, desktop: false }}
            bulletStyle="solid"
            className="mt-[30px]"
            bulletsClassName="mt-[46px] gap-[12px]"
          >
            {[...interest].reverse().map((i) => (
              <InterestItem key={i.label} item={i} />
            ))}
          </Slider>
        </div>
        <ul className="mx-auto mt-[31px] hidden max-w-[681px] grid-cols-3 md:grid">
          {interest.map((i) => (
            <li key={i.label}>
              <InterestItem item={i} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function InterestItem({ item: i }: { item: (typeof interest)[number] }) {
  return (
    <a href={i.href} target="_blank" rel="noopener" className="group flex flex-col items-center text-center">
      <span className="flex h-[100px] items-end">
        <Image src={`${ASSET}/${i.icon}`} alt="" width={i.w} height={i.h} unoptimized className="transition-transform duration-300 group-hover:-translate-y-1" />
      </span>
      <span className="mt-[11px] text-[16px] leading-[25.6px] font-medium text-[#1a1a1a] md:mt-[18px] md:text-[18px] md:leading-[28.8px]">
        {i.label}
      </span>
    </a>
  );
}
