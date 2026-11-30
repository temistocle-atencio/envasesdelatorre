# Envases De La Torre

Página web de **Envases De La Torre**, tienda de envases para perfumería, cosméticos y más.

📍 Calle 7 # 9 - 03, Riohacha
💬 Pedidos por WhatsApp: https://wa.me/qr/2HTN73WP56UKO1
📷 Instagram: [@envasesdelatorre](https://www.instagram.com/envasesdelatorre/)

## Qué tiene la página

**Tienda (clientes):**
- Catálogo con buscador y filtros por categoría
- Carrito con cantidades (respeta cantidad mínima y de a cuántas unidades se vende)
- Pedido con datos del cliente y entrega en tienda o domicilio
- Página de confirmación con número de pedido y botón para enviarlo por WhatsApp

**Panel de administración (`/admin`):**
- Entrar con correo y contraseña
- Pedidos: lista en tiempo real, cambio de estado y botón para escribirle al cliente por WhatsApp
- Productos: crear, editar, subir fotos, precios, existencias y agotados
- Categorías, usuarios y ajustes (número de WhatsApp, horario, domicilios)

**Roles:**

| Rol | Qué puede hacer |
|---|---|
| Administrador | Todo |
| Vendedor | Atender pedidos y cambiar existencias o agotados |
| Sin rol | Nada (cuenta recién creada, esperando aprobación) |

## Tecnologías

- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase (base de datos PostgreSQL, usuarios y fotos)

## Base de datos

El esquema está en `supabase/migrations/`:

- `0001_tienda.sql`: tablas, roles, reglas de seguridad (RLS) y fotos
- `0002_datos_iniciales.sql`: categorías, ajustes y productos de ejemplo

Los precios de un pedido siempre se calculan en la base de datos (función `crear_pedido`), no en el navegador.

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
- `src/components/sites/envasesdelatorre/data.ts`: textos y enlaces fijos
- `src/components/sites/envasesdelatorre/admin/`: panel de administración
- `src/lib/`: conexión con Supabase, carrito y datos de la tienda
- `src/app/pedido/`: páginas de pedido y confirmación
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
