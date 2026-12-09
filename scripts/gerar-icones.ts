/**
 * Gera os icones PNG do PWA a partir da geometria da marca Vinculo.
 *
 * Nao depende de bibliotecas externas: rasteriza formas com funcoes de
 * distanciasigned-distance e codifica o PNG com zlib nativo do Node.
 * Execute com: npm run icons
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

/* -------------------------------------------------------------------------- */
/* Codificacao PNG                                                             */
/* -------------------------------------------------------------------------- */

const TABELA_CRC = (() => {
  const tabela = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tabela[n] = c >>> 0;
  }
  return tabela;
})();

function crc32(buffer: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = TABELA_CRC[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(tipo: string, dados: Buffer): Buffer {
  const comprimento = Buffer.alloc(4);
  comprimento.writeUInt32BE(dados.length, 0);
  const tipoBuffer = Buffer.from(tipo, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tipoBuffer, dados])), 0);
  return Buffer.concat([comprimento, tipoBuffer, dados, crc]);
}

function codificarPng(largura: number, altura: number, rgba: Uint8Array): Buffer {
  const assinatura = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largura, 0);
  ihdr.writeUInt32BE(altura, 4);
  ihdr[8] = 8; // profundidade de bits
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Cada scanline e prefixada pelo byte de filtro (0 = None).
  const bruto = Buffer.alloc((largura * 4 + 1) * altura);
  for (let y = 0; y < altura; y += 1) {
    const destino = y * (largura * 4 + 1);
    bruto[destino] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * largura * 4, largura * 4).copy(
      bruto,
      destino + 1,
    );
  }

  const idat = deflateSync(bruto, { level: 9 });

  return Buffer.concat([
    assinatura,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* -------------------------------------------------------------------------- */
/* Geometria (coordenadas do viewBox 512x512)                                  */
/* -------------------------------------------------------------------------- */

type Pt = { x: number; y: number };

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, amostras = 96): Pt[] {
  const pontos: Pt[] = [];
  for (let i = 0; i <= amostras; i += 1) {
    const t = i / amostras;
    const u = 1 - t;
    pontos.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return pontos;
}

const BRACO_ESQUERDO = bezier({ x: 136, y: 366 }, { x: 118, y: 268 }, { x: 186, y: 194 }, { x: 256, y: 194 });
const BRACO_DIREITO = bezier({ x: 376, y: 366 }, { x: 394, y: 268 }, { x: 326, y: 194 }, { x: 256, y: 194 });

function distanciaPolyline(px: number, py: number, pontos: Pt[]): number {
  let menor = Infinity;
  for (let i = 0; i < pontos.length - 1; i += 1) {
    const a = pontos[i];
    const b = pontos[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const comprimento2 = dx * dx + dy * dy;
    let t = comprimento2 === 0 ? 0 : ((px - a.x) * dx + (py - a.y) * dy) / comprimento2;
    t = Math.max(0, Math.min(1, t));
    const cx = a.x + t * dx;
    const cy = a.y + t * dy;
    const d = Math.hypot(px - cx, py - cy);
    if (d < menor) menor = d;
  }
  return menor;
}

function distanciaArredondada(px: number, py: number, tamanho: number, raio: number): number {
  const metade = tamanho / 2;
  const qx = Math.abs(px - metade) - (metade - raio);
  const qy = Math.abs(py - metade) - (metade - raio);
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    raio
  );
}

/* -------------------------------------------------------------------------- */
/* Cores                                                                       */
/* -------------------------------------------------------------------------- */

function misturar(a: number[], b: number[], t: number): number[] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

const BRANCO = [255, 255, 255];
const TEAL_CLARO = [94, 234, 212];
const ROXO = [74, 56, 216];
const VIOLETA = [109, 91, 245];

/* -------------------------------------------------------------------------- */
/* Rasterizacao                                                                */
/* -------------------------------------------------------------------------- */

function rasterizar(tamanho: number): Uint8Array {
  const saida = new Uint8Array(tamanho * tamanho * 4);
  const escala = 512 / tamanho;
  const SUPERSAMPLE = 3;

  for (let y = 0; y < tamanho; y += 1) {
    for (let x = 0; x < tamanho; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
        for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
          const px = (x + (sx + 0.5) / SUPERSAMPLE) * escala;
          const py = (y + (sy + 0.5) / SUPERSAMPLE) * escala;

          // Fundo: quadrado arredondado com gradiente diagonal.
          const dFundo = distanciaArredondada(px, py, 512, 116);
          if (dFundo > 0) continue;

          const t = Math.min(1, Math.max(0, (px + py) / 1024));
          let cor = t < 0.55 ? misturar(VIOLETA, ROXO, t / 0.55) : misturar(ROXO, [14, 165, 164], (t - 0.55) / 0.45);

          // Bracos que abraçam o no central.
          const dEsq = distanciaPolyline(px, py, BRACO_ESQUERDO);
          const dDir = distanciaPolyline(px, py, BRACO_DIREITO);
          if (dEsq <= 23) cor = BRANCO;
          else if (dDir <= 23) cor = TEAL_CLARO;

          // No central: circulo branco com nucleo violeta.
          if (Math.hypot(px - 256, py - 172) <= 44) cor = BRANCO;
          if (Math.hypot(px - 256, py - 172) <= 26) cor = ROXO;

          r += cor[0];
          g += cor[1];
          b += cor[2];
          a += 255;
        }
      }

      const total = SUPERSAMPLE * SUPERSAMPLE;
      const indice = (y * tamanho + x) * 4;
      if (a === 0) {
        saida[indice] = 0;
        saida[indice + 1] = 0;
        saida[indice + 2] = 0;
        saida[indice + 3] = 0;
      } else {
        saida[indice] = Math.round(r / (a / 255));
        saida[indice + 1] = Math.round(g / (a / 255));
        saida[indice + 2] = Math.round(b / (a / 255));
        saida[indice + 3] = Math.round(a / total);
      }
    }
  }

  return saida;
}

/* -------------------------------------------------------------------------- */
/* Execucao                                                                    */
/* -------------------------------------------------------------------------- */

const saidaDir = path.join(process.cwd(), "public", "brand");
mkdirSync(saidaDir, { recursive: true });

for (const tamanho of [192, 512]) {
  const png = codificarPng(tamanho, tamanho, rasterizar(tamanho));
  const arquivo = path.join(saidaDir, `vinculo-icone-${tamanho}.png`);
  writeFileSync(arquivo, png);
  console.log(`icone ${tamanho}x${tamanho} -> ${arquivo} (${(png.length / 1024).toFixed(1)} KB)`);
}

// Favicon 32x32 tambem em PNG (o Next.js aceita icon.png na pasta app/).
const favicon = codificarPng(32, 32, rasterizar(32));
writeFileSync(path.join(process.cwd(), "src", "app", "icon.png"), favicon);
console.log("favicon 32x32 -> src/app/icon.png");
