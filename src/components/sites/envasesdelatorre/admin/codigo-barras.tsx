// Dibujo de códigos de barras EAN-13 (los de los productos en Colombia empiezan por 770).

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const PARIDAD = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function digitoControl(doce: string) {
  let suma = 0;
  for (let i = 0; i < 12; i++) suma += Number(doce[i]) * (i % 2 === 0 ? 1 : 3);
  return String((10 - (suma % 10)) % 10);
}

export const esEan13 = (c: string) => /^\d{13}$/.test(c) && digitoControl(c.slice(0, 12)) === c[12];

/** Barras del código: devuelve los módulos (1 = barra negra). */
function modulos(codigo: string) {
  const izquierda = codigo.slice(1, 7);
  const derecha = codigo.slice(7);
  const paridad = PARIDAD[Number(codigo[0])];
  let bits = "101";
  for (let i = 0; i < 6; i++) bits += (paridad[i] === "L" ? L : G)[Number(izquierda[i])];
  bits += "01010";
  for (const d of derecha) bits += R[Number(d)];
  return bits + "101";
}

/** Código de barras en SVG. Si el código no es EAN-13 se dibuja con un patrón simple (Code 39 no hace falta aquí). */
export function CodigoBarras({ codigo, alto = 52, className }: { codigo: string; alto?: number; className?: string }) {
  if (!esEan13(codigo)) {
    return <p className="titulo-p text-center font-mono text-[18px] tracking-[0.2em]">{codigo}</p>;
  }
  const bits = modulos(codigo);
  const guardas = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
  const ancho = bits.length + 14;
  return (
    <svg viewBox={`0 0 ${ancho} ${alto + 12}`} className={className} role="img" aria-label={`Código de barras ${codigo}`} shapeRendering="crispEdges">
      <rect width={ancho} height={alto + 12} fill="#fff" />
      {[...bits].map((b, i) =>
        b === "1" ? <rect key={i} x={i + 9} y={0} width={1} height={guardas.has(i) ? alto + 5 : alto} fill="#111" /> : null,
      )}
      <text x={3} y={alto + 11} fontSize={10} fontFamily="monospace" fill="#111">
        {codigo[0]}
      </text>
      <text x={9 + 3 + 21} y={alto + 11} fontSize={10} fontFamily="monospace" textAnchor="middle" fill="#111" letterSpacing={1.6}>
        {codigo.slice(1, 7)}
      </text>
      <text x={9 + 50 + 21} y={alto + 11} fontSize={10} fontFamily="monospace" textAnchor="middle" fill="#111" letterSpacing={1.6}>
        {codigo.slice(7)}
      </text>
    </svg>
  );
}

/** Imprime una etiqueta con el nombre, el precio y el código de barras. */
export function imprimirEtiqueta(nombre: string, precio: string, codigo: string, svg: string) {
  const w = window.open("", "_blank", "width=420,height=360");
  if (!w) return;
  const esc = (v: string) => v.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Etiqueta ${esc(codigo)}</title>
<style>@page{size:60mm 40mm;margin:2mm}body{margin:0;font-family:Arial,sans-serif;text-align:center}
.n{font-size:11px;font-weight:bold;margin:2px 0}.p{font-size:13px;font-weight:bold;margin:2px 0}svg{width:52mm;height:auto}</style></head>
<body><p class="n">${esc(nombre)}</p>${svg}<p class="p">${esc(precio)}</p><script>window.onload=()=>{window.print()}</script></body></html>`);
  w.document.close();
}
