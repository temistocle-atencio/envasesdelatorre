# Envases De La Torre

Página web de **Envases De La Torre**, tienda de envases para perfumería, cosméticos y más.

📍 Calle 7 # 9 - 03, Riohacha
💬 Pedidos por WhatsApp: https://wa.me/qr/2HTN73WP56UKO1
📷 Instagram: [@envasesdelatorre](https://www.instagram.com/envasesdelatorre/)

## Qué tiene la página

- Menú con categorías de productos
- Buscador
- Categorías: alimentos, cosméticos, farmacéuticos, industriales, tapas, válvulas y varios
- Productos más buscados y más vendidos
- Carrusel de productos destacados
- Botón de WhatsApp para hacer pedidos
- Diseño adaptado a celular y computador

## Tecnologías

- Next.js
- React
- TypeScript
- Tailwind CSS

## Cómo ejecutarlo

Se necesita Node.js 24 o superior.

```bash
npm install
npm run dev
```

Luego abrir http://localhost:3000 en el navegador.

Para revisar que todo compile bien:

```bash
npm run check
```

## Dónde está cada cosa

- `src/app/page.tsx`: página de inicio
- `src/components/sites/envasesdelatorre/`: componentes de la página
- `src/components/sites/envasesdelatorre/data.ts`: textos, productos, precios y enlaces (aquí se cambian los productos)
- `public/sites/envasesdelatorre/`: imágenes y logo

## Publicar en GitHub Pages

La página se publica sola con GitHub Actions (archivo `.github/workflows/deploy.yml`) cada vez que se suben cambios a la rama `main`.

Solo hay que activarlo una vez: en GitHub ir a **Settings → Pages** y en **Source** elegir **GitHub Actions**.

Enlace de la página: https://temistocle-atencio.github.io/envasesdelatorre/

## Generar los archivos estáticos (por ejemplo para Hostinger)

```bash
STATIC_EXPORT=true npm run build
```

Los archivos quedan en la carpeta `out`, listos para subir.
