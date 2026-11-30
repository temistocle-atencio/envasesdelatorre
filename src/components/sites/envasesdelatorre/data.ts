export const ASSET = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/sites/envasesdelatorre`;

export const brand = {
  name: "Envases De La Torre",
  logo: "logo-envases-de-la-torre.png",
  logoW: 142,
  logoH: 68,
  // Completar con el año real de fundación.
  founded: "2 de abril",
};

export const whatsappHref = "https://wa.me/qr/2HTN73WP56UKO1";
export const instagramHref = "https://www.instagram.com/envasesdelatorre/";
export const threadsHref = "https://www.threads.net/@envasesdelatorre";
export const address = "Calle 7 # 9 - 03, Riohacha";
export const mapsHref = "https://www.google.com/maps/search/?api=1&query=Calle+7+%239-03+Riohacha+La+Guajira";
export const mapsEmbed = "https://maps.google.com/maps?q=Calle%207%20%239-03%2C%20Riohacha%2C%20La%20Guajira&z=16&output=embed";

export const nav = [
  { label: "Productos", href: "#productos" },
  { label: "Cómo comprar", href: "#como-comprar" },
  { label: "Nosotros", href: "#nosotros" },
  { label: "Contacto", href: "#contacto" },
];

export const steps = [
  { title: "Arma tu carrito", text: "Elige tus envases y las cantidades que necesitas. Si no ves algo, pregúntanos." },
  { title: "Envía tu pedido", text: "Déjanos tus datos y si recoges en la tienda o quieres domicilio. Recibes un número de pedido." },
  { title: "Te confirmamos por WhatsApp", text: `Te escribimos para confirmar precio y entrega. También puedes recoger en ${address}.` },
];

export const social = [
  { label: "Instagram", href: instagramHref, icon: "icon-instagram.svg" },
  { label: "Threads", href: threadsHref, icon: "icon-threads.svg" },
];
