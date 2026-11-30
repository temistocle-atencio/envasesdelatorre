import type { Metadata } from "next";
import { SiteFooter } from "@/components/sites/envasesdelatorre/site-footer";
import { SiteHeader } from "@/components/sites/envasesdelatorre/site-header";
import { address, brand } from "@/components/sites/envasesdelatorre/data";

export const metadata: Metadata = { title: "Política de tratamiento de datos | Envases De La Torre" };

export default function PrivacidadPage() {
  return (
    <div className="relative bg-white font-[family-name:var(--font-montserrat)] text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-[760px] px-5 py-14 text-[15px] leading-relaxed text-body [&_h2]:mt-8 [&_h2]:text-[19px] [&_h2]:font-bold [&_h2]:text-ink [&_li]:mt-1 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="text-[28px] font-bold text-ink sm:text-[34px]">Política de tratamiento de datos personales</h1>
        <p className="mt-3">
          En cumplimiento de la Ley 1581 de 2012 y el Decreto 1377 de 2013, {brand.name} informa cómo trata los datos personales de sus clientes.
        </p>

        <h2>Responsable</h2>
        <p>
          {brand.name}, ubicada en {address}. Canal de contacto: WhatsApp de la tienda.
        </p>

        <h2>Datos que recogemos</h2>
        <ul>
          <li>Nombre, número de celular y, si lo das, correo electrónico.</li>
          <li>Dirección de entrega, cuando pides domicilio.</li>
          <li>Los productos de tu pedido y las notas que escribas.</li>
        </ul>

        <h2>Para qué los usamos</h2>
        <ul>
          <li>Atender, confirmar y entregar tus pedidos.</li>
          <li>Comunicarnos contigo por WhatsApp, llamada o correo sobre tu pedido.</li>
          <li>Llevar el registro de ventas de la tienda.</li>
        </ul>
        <p className="mt-2">No vendemos ni compartimos tus datos con terceros, salvo cuando la ley lo exija.</p>

        <h2>Tus derechos</h2>
        <p>Como titular de los datos puedes:</p>
        <ul>
          <li>Conocer, actualizar y corregir tus datos.</li>
          <li>Pedir prueba de la autorización que nos diste.</li>
          <li>Saber qué uso les hemos dado.</li>
          <li>Revocar la autorización o pedir que borremos tus datos, cuando no exista un deber legal de conservarlos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li>
        </ul>

        <h2>Cómo ejercerlos</h2>
        <p>
          Escríbenos por WhatsApp o visítanos en {address}. Respondemos consultas en máximo 10 días hábiles y reclamos en máximo 15 días hábiles.
        </p>

        <h2>Seguridad</h2>
        <p>Los datos se guardan en un servicio con acceso restringido: solo el personal autorizado de la tienda puede verlos.</p>

        <h2>Vigencia</h2>
        <p>Esta política rige desde su publicación. Los datos se conservan mientras sean necesarios para los fines descritos.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
