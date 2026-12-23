import { COLORS, type Coffee, type Flag } from './coffees'

const { arena, arenaClara, oliva, tinta, sandia } = COLORS
type Ctx = CanvasRenderingContext2D

/** Cada bandera se dibuja en una matriz de 8x8 módulos de tamaño `m`. */
const flags: Record<Flag, (c: Ctx, m: number) => void> = {
  diagonales(c, m) {
    fill(c, oliva, 0, 0, 8 * m, 8 * m)
    for (let i = -4; i < 8; i += 2) band(c, i === 2 ? sandia : i % 4 === 0 ? tinta : arenaClara, [[i, 8], [i + 1, 8], [i + 9, 0], [i + 8, 0]], m)
  },
  semicirculos(c, m) {
    fill(c, arenaClara, 0, 0, 8 * m, 8 * m)
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        c.fillStyle = y === 2 ? sandia : (x + y) % 2 ? tinta : oliva
        c.beginPath()
        const up = (x + y) % 2 === 0
        c.arc((x * 2 + 1) * m, (y * 2 + (up ? 2 : 0)) * m, m, up ? Math.PI : 0, up ? 0 : Math.PI)
        c.fill()
      }
  },
  damero(c, m) {
    fill(c, tinta, 0, 0, 8 * m, 8 * m)
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) fill(c, y === 5 ? sandia : y < 4 ? arenaClara : oliva, (x * 2 + (y % 2)) * m, y * m, m, m)
  },
  arcos(c, m) {
    fill(c, oliva, 0, 0, 8 * m, 8 * m)
    const ring = [arenaClara, oliva, tinta, sandia, arenaClara, tinta, oliva]
    ring.forEach((color, i) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(4 * m, 8 * m, (7.4 - i) * m, Math.PI, 0)
      c.fill()
    })
  },
  escalones(c, m) {
    fill(c, arenaClara, 0, 0, 8 * m, 8 * m)
    for (let x = 0; x < 8; x++) {
      const h = x < 4 ? x + 1 : 8 - x
      fill(c, oliva, x * m, (8 - h * 1.5) * m, m, h * 1.5 * m)
      fill(c, tinta, x * m, 0, m, (5 - h) * 0.9 * m)
      fill(c, sandia, x * m, (8 - h * 1.5) * m, m, m * 0.9)
    }
  },
  ondas(c, m) {
    fill(c, arenaClara, 0, 0, 8 * m, 8 * m)
    ;[tinta, oliva, sandia, tinta, oliva].forEach((color, i) => {
      c.strokeStyle = color
      c.lineWidth = m * 0.92
      c.beginPath()
      for (let x = -1; x <= 9; x += 0.1) c.lineTo(x * m, (0.85 + i * 1.6 + Math.sin(x * Math.PI * 0.5) * 0.62) * m)
      c.stroke()
    })
  },
}

function fill(c: Ctx, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function band(c: Ctx, color: string, points: number[][], m: number) {
  c.fillStyle = color
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x * m, y * m))
  c.fill()
}

/** Dibuja solo la bandera, para usarla fuera de la bolsa. */
export function drawFlag(canvas: HTMLCanvasElement, flag: Flag, size: number) {
  canvas.width = canvas.height = size
  flags[flag](canvas.getContext('2d')!, size / 8)
}

/** Frente completo de la bolsa. */
export function drawLabel(coffee: Coffee, grain: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  const W = (canvas.width = 1024)
  const H = (canvas.height = 1536)
  const c = canvas.getContext('2d')!
  fill(c, arena, 0, 0, W, H)
  const x = 112
  const w = W - x * 2

  c.fillStyle = tinta
  c.textBaseline = 'alphabetic'
  c.fontStretch = 'expanded'
  c.font = '800 176px "Archivo Variable"'
  c.letterSpacing = '-9px'
  // El logotipo ocupa exactamente el ancho de la bandera.
  const logo = c.measureText('Lacorso').width
  c.save()
  c.translate(x, 414)
  c.scale(w / (logo - 9), w / (logo - 9))
  c.fillText('Lacorso', -8, 0)
  c.restore()

  c.save()
  c.translate(x, 462)
  c.beginPath()
  c.rect(0, 0, w, w * 0.86)
  c.clip()
  c.scale(1, 0.86)
  flags[coffee.flag](c, w / 8)
  c.restore()

  const y = 462 + w * 0.86
  c.fontStretch = 'normal'
  c.letterSpacing = '-3px'
  c.font = '750 92px "Archivo Variable"'
  c.fillText(coffee.name, x - 4, y + 104)
  c.letterSpacing = '0px'
  c.font = '500 34px "Archivo Variable"'
  c.fillText(`${coffee.country}, ${coffee.region}`, x, y + 160)
  c.textAlign = 'right'
  c.fillText(`Tueste ${coffee.roast.toLowerCase()}`, x + w, y + 160)
  c.fillText('250 g', x + w, y + 98)
  c.textAlign = 'left'
  // El grano del papel se nota también a través de la tinta.
  c.globalAlpha = 0.62
  c.fillStyle = c.createPattern(grain, 'repeat')!
  c.fillRect(0, 0, W, H)
  return canvas
}
