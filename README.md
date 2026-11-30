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
- **Vender:** caja del local con lector de código de barras, ventas en espera, cobro con vueltas o por Nequi/Daviplata/transferencia/tarjeta, fiado y recibo para imprimir o mandar por WhatsApp
- **Resumen:** pedidos nuevos, ventas del mes, agotados y lo más pedido; aviso con sonido cuando llega un pedido
- **Pedidos en línea:** estados, cobro y botón para escribirle al cliente por WhatsApp
- **Inventario:** productos (código de barras, stock, valor de compra y de venta, importar y exportar a Excel) y categorías
- **Compras:** nueva compra (sube el stock), órdenes de compra (se envían por WhatsApp y al recibirlas se vuelven compra), historial con anulación y proveedores
- **Gastos:** gastos de contado o a crédito, gastos fijos del mes, categorías, gastos por categoría y presupuesto mensual
- **Cuentas:** cuentas por cobrar, cuentas por pagar (con abonos) y flujo de efectivo
- **Ajustes:** usuarios y configuración de la tienda

**Roles:**

| Rol | Qué puede hacer |
|---|---|
| Administrador | Todo |
| Vendedor | Atender pedidos, cobrarlos, ver productos y cambiar existencias o agotados |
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
- `0003_demo_y_datos.sql`: modo demostración y autorización de datos personales
- `0004_inventario_compras_gastos_cuentas.sql`: compras, proveedores, gastos y movimientos de dinero
- `0005_vender_ordenes_gastos_fijos_presupuesto.sql`: venta en el local, stock de pedidos en línea, órdenes de compra, gastos fijos y presupuesto

El stock de un pedido en línea se descuenta al confirmarlo y se devuelve si se cancela. Una venta en el local lo descuenta al cobrarla.

Toda plata que entra o sale queda en la tabla `movimientos`; de ahí salen los saldos de las cuentas y el flujo de efectivo.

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
