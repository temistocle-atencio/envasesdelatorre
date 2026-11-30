import Image from "next/image";
import { ASSET, brand, footerContact, footerProducts, social } from "./data";

const heading = "text-[14px] leading-[14px] font-bold text-[#d6ffbc]";
const link = "flex min-h-[36px] items-center text-[14px] leading-[20px] font-medium text-white hover:underline";

export function SiteFooter() {
  return (
    <footer id="contacto" className="scroll-mt-[87px] bg-[#188436] pt-[50px] pb-[40px] text-white md:pb-[36px]">
      <div className="mx-auto px-[20px] min-[1025px]:max-w-[1230px] min-[1025px]:px-0">
        <hr className="border-0 border-t border-white" />
        <div className="grid gap-y-[20px] pt-[55px] min-[1025px]:grid-cols-[306px_255px_306px] min-[1025px]:justify-center min-[1025px]:gap-x-[80px] min-[1025px]:pt-[77px] min-[1025px]:pb-[90px]">
          <div id="nosotros" className="scroll-mt-[120px]">
            <span className="inline-block rounded-[16px] bg-white px-[18px] py-[10px]">
              <Image src={`${ASSET}/${brand.logo}`} alt={brand.name} width={brand.logoW} height={brand.logoH} unoptimized className="h-[97px] w-auto" />
            </span>
            <p className="mt-[20px] text-[14px] leading-[19.6px] font-medium">
              Somos Envases De La Torre, una tienda de envases en Riohacha. Tenemos envases para perfumería, cosméticos y mucho más para tu negocio.
            </p>
            <ul className="mt-[20px] flex gap-[8px]">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener" aria-label={s.label} className="block size-[27px] hover:opacity-80">
                    <Image src={`${ASSET}/${s.icon}`} alt="" width={27} height={27} unoptimized />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="Nuestros productos" className="mt-[7px] min-[1025px]:mt-0">
            <p className={heading}>Nuestros productos</p>
            <ul className="mt-[20px]">
              {footerProducts.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener" className={link}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className={heading}>Servicio al cliente</p>
            <ul className="mt-[20px] flex flex-col gap-[8px]">
              {footerContact.map((c) => (
                <li key={c.label}>
                  <a href={c.href} target="_blank" rel="noopener" className="flex items-center gap-[6px] text-[14px] leading-[22.4px] font-medium hover:underline">
                    <Image src={`${ASSET}/${c.icon}`} alt="" width={12} height={12} unoptimized className="size-[12px]" />
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <hr className="mt-[70px] border-0 border-t border-white min-[1025px]:mt-0" />
        <p className="mt-[40px] text-center text-[12px] leading-[12px] font-medium">
          Copyright © {new Date().getFullYear()} {brand.name}. Todos los derechos reservados
        </p>
      </div>
    </footer>
  );
}
