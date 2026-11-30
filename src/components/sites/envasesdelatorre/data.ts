export const ASSET = "/sites/envasesdelatorre";

export const brand = {
  name: "Envases De La Torre",
  logo: "logo-envases-de-la-torre.png",
  logoW: 142,
  logoH: 68,
};

export const whatsappHref = "https://wa.me/qr/2HTN73WP56UKO1";
export const instagramHref = "https://www.instagram.com/envasesdelatorre/";
export const threadsHref = "https://www.threads.net/@envasesdelatorre";
export const address = "Calle 7 # 9 - 03, Riohacha";
export const mapsHref = "https://www.google.com/maps/search/?api=1&query=Calle+7+%239-03+Riohacha+La+Guajira";

export const nav = [
  { label: "Nosotros", href: "#nosotros" },
  { label: "Productos", href: "#productos" },
  { label: "Contáctanos", href: "#contacto" },
];

export const tiendaHref = whatsappHref;

export type Category = {
  label: string;
  href: string;
  icon: string;
  w: number;
  h: number;
};

export const categories: Category[] = [
  { label: "Alimentos", href: whatsappHref, icon: "alimentos-icon.svg", w: 55, h: 52 },
  { label: "Cosméticos", href: whatsappHref, icon: "cosmeticos-icon.svg", w: 25, h: 60 },
  { label: "Farmacéuticos", href: whatsappHref, icon: "farmaceuticos-icon.svg", w: 49, h: 60 },
  { label: "Industriales / Aseo", href: whatsappHref, icon: "industriales-aseo-icon.svg", w: 32, h: 59 },
  { label: "Tapas", href: whatsappHref, icon: "tapas-icon.svg", w: 55, h: 40 },
  { label: "Válvulas y pistolas", href: whatsappHref, icon: "valvulas-pistolas-icon.svg", w: 72, h: 55 },
  { label: "Varios", href: whatsappHref, icon: "varios-icon.svg", w: 45, h: 60 },
];

export const banners = [
  { label: "Envases de vidrio", href: whatsappHref, image: "envases-de-vidrio.webp" },
  { label: "Envases plásticos", href: whatsappHref, image: "envases-plasticos.webp" },
  { label: "Goteros de lujo", href: whatsappHref, image: "goteros-de-lujo.webp" },
  { label: "Envases para perfumes", href: whatsappHref, image: "envases-para-perfume.webp" },
];

export const featuredSlides = [
  { image: "envases-conservas.webp", alt: "Envases para conservas" },
  { image: "envases-jugos.webp", alt: "Envases ideales para jugo" },
  { image: "envases-150ml.webp", alt: "Envase x 150 ml" },
];

export type Product = {
  id: number;
  name: string;
  image: string;
  ref: string;
  price: string;
  units: string;
  soldOut: boolean;
  qty?: { min: number; step: number; max: number };
};

// Productos de ejemplo: cambiar por los productos y precios reales de la tienda.
export const products: Product[] = [
  {
    id: 1,
    name: "Tapa #28 Blanca",
    image: "AJ-5-Foto-1-1-600x600.jpg",
    ref: "Ref. AJ5 | La Caja Viene  X 4800 unidades",
    price: "55",
    units: "100 unds a $5.500 IVA INCLUIDO",
    soldOut: true,
  },
  {
    id: 2,
    name: "Tapa #28 Azul Oscuro",
    image: "AJ-12-Foto-1-600x600.jpg",
    ref: "Ref. AJ12 | La Caja Viene  X 4800 unidades",
    price: "55",
    units: "100 unds a $5.500 IVA INCLUIDO",
    soldOut: true,
  },
  {
    id: 3,
    name: "Tapa #28 Negra",
    image: "AJ-11-Foto-1-600x600.jpg",
    ref: "Ref. AJ11 | La Caja Viene X 4800 unidades",
    price: "54",
    units: "100 unds a $5.400 IVA INCLUIDO",
    soldOut: false,
    qty: { min: 100, step: 100, max: 10000 },
  },
  {
    id: 4,
    name: "Envase Flint X 230 ML Compota",
    image: "DC-28-Foto-1-1-600x600.jpg",
    ref: "Ref. DC28 | La Caja viene X 24 unidades",
    price: "1.304",
    units: "24 unds a $31.296 IVA INCLUIDO",
    soldOut: false,
    qty: { min: 24, step: 24, max: 1000000000 },
  },
];

export const interest = [
  { label: "Punto de venta", href: mapsHref, icon: "puntos-de-venta.svg", w: 99, h: 99 },
  { label: "Pedidos por WhatsApp", href: whatsappHref, icon: "tienda.svg", w: 109, h: 100 },
  { label: "Instagram", href: instagramHref, icon: "blog.svg", w: 114, h: 100 },
];

export const footerProducts = [
  { label: "Envases para perfumería", href: whatsappHref },
  { label: "Envases para cosméticos", href: whatsappHref },
  { label: "Frascos para alimentos", href: whatsappHref },
  { label: "Goteros", href: whatsappHref },
  { label: "Tapas", href: whatsappHref },
  { label: "Válvulas y pistolas", href: whatsappHref },
  { label: "Varios", href: whatsappHref },
];

export const footerContact = [
  { label: "Escríbenos por WhatsApp", href: whatsappHref, icon: "icon-phone.svg" },
  { label: address, href: mapsHref, icon: "icon-location.svg" },
];

export const social = [
  { label: "Instagram", href: instagramHref, icon: "icon-instagram.svg" },
  { label: "Threads", href: threadsHref, icon: "icon-threads.svg" },
];
