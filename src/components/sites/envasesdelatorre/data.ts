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
// Completar con el horario real de la tienda.
export const schedule: string[] = [];

export const nav = [
  { label: "Productos", href: "#productos" },
  { label: "Cómo comprar", href: "#como-comprar" },
  { label: "Nosotros", href: "#nosotros" },
  { label: "Contacto", href: "#contacto" },
];

export type CategoryId = "perfumeria" | "cosmeticos" | "goteros" | "roll-on" | "vidrio" | "plasticos" | "tapas";

export const categories: { id: CategoryId; label: string; description: string }[] = [
  { id: "perfumeria", label: "Perfumería", description: "Atomizadores y frascos para perfume" },
  { id: "cosmeticos", label: "Cosméticos", description: "Potes, cremeras y envases para cremas" },
  { id: "goteros", label: "Goteros", description: "Para aceites, esencias y sueros" },
  { id: "roll-on", label: "Roll-on", description: "Para fragancias y aceites" },
  { id: "vidrio", label: "Frascos de vidrio", description: "Para alimentos, velas y más" },
  { id: "plasticos", label: "Envases plásticos", description: "Botellas, galones y dispensadores" },
  { id: "tapas", label: "Tapas y válvulas", description: "Tapas, atomizadores y pistolas" },
];

export type Product = {
  id: string;
  name: string;
  category: CategoryId;
  detail: string;
  /** Precio en pesos. Si no hay precio se muestra "Consultar precio". */
  price?: number;
  /** Ruta de la foto dentro de /public. Si no hay foto se muestra un dibujo. */
  image?: string;
  soldOut?: boolean;
};

// Productos de ejemplo. Cuando esté el panel de administración se cargarán desde la base de datos.
export const products: Product[] = [
  { id: "p1", name: "Frasco atomizador para perfume", category: "perfumeria", detail: "Vidrio transparente con atomizador" },
  { id: "p2", name: "Frasco gotero ámbar", category: "goteros", detail: "Vidrio ámbar con gotero" },
  { id: "p3", name: "Frasco roll-on", category: "roll-on", detail: "Vidrio con bola roll-on" },
  { id: "p4", name: "Pote para crema", category: "cosmeticos", detail: "Con tapa rosca" },
  { id: "p5", name: "Frasco de vidrio con tapa", category: "vidrio", detail: "Boca ancha, tapa metálica" },
  { id: "p6", name: "Botella plástica con dispensador", category: "plasticos", detail: "Para jabón, gel o shampoo" },
  { id: "p7", name: "Tapa con válvula atomizadora", category: "tapas", detail: "Para frascos de perfume" },
  { id: "p8", name: "Pote cosmético pequeño", category: "cosmeticos", detail: "Ideal para muestras" },
];

export const steps = [
  { title: "Elige tus envases", text: "Mira el catálogo o cuéntanos qué producto vas a envasar y te ayudamos a escoger." },
  { title: "Escríbenos por WhatsApp", text: "Te confirmamos disponibilidad, precio y cantidades." },
  { title: "Recoge tu pedido", text: `Pasa por nuestra tienda en ${address}.` },
];

export const social = [
  { label: "Instagram", href: instagramHref, icon: "icon-instagram.svg" },
  { label: "Threads", href: threadsHref, icon: "icon-threads.svg" },
];

export function formatPrice(value: number) {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value);
}
