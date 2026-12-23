// Genera las texturas de papel de public/texturas. Uso: node scripts/texturas.mjs
import sharp from 'sharp'

let seed = 7
const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
const OUT = new URL('../public/texturas/', import.meta.url).pathname
const mod = (a, n) => ((a % n) + n) % n

/** Ruido suave que se repite sin costura. */
function noise(w, h, radius, passes = 2) {
  let a = Float32Array.from({ length: w * h }, () => random() - 0.5)
  for (let pass = 0; pass < passes; pass++)
    for (const horizontal of [true, false]) {
      const b = new Float32Array(w * h)
      const [n, m] = horizontal ? [w, h] : [h, w]
      const at = (i, j) => (horizontal ? j * w + mod(i, w) : mod(i, h) * w + j)
      for (let j = 0; j < m; j++) {
        let sum = 0
        for (let i = -radius; i <= radius; i++) sum += a[at(i, j)]
        for (let i = 0; i < n; i++) {
          b[at(i, j)] = sum
          sum += a[at(i + radius + 1, j)] - a[at(i - radius, j)]
        }
      }
      a = b
    }
  const peak = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length)
  return a.map((v) => v / peak)
}
/** Fibras sueltas de papel reciclado. */
function fibers(target, w, h, count, length, strength) {
  for (let f = 0; f < count; f++) {
    let x = random() * w
    let y = random() * h
    let angle = random() * Math.PI * 2
    const bend = (random() - 0.5) * 0.16
    const value = (random() < 0.62 ? -1 : 1) * strength * (0.4 + random())
    for (let i = 0, n = length * (0.4 + random()); i < n; i++) {
      target[mod(Math.round(y), h) * w + mod(Math.round(x), w)] += value * Math.sin((i / n) * Math.PI)
      x += Math.cos(angle)
      y += Math.sin(angle)
      angle += bend
    }
  }
}

// 1) Papel para los fondos: luces y sombras con transparencia, sirve sobre cualquier color.
{
  const S = 512
  const grain = noise(S, S, 1, 1)
  const tooth = noise(S, S, 3)
  const cloud = noise(S, S, 34, 3)
  const v = Float32Array.from({ length: S * S }, (_, i) => grain[i] * 0.03 + tooth[i] * 0.011 + cloud[i] * 0.004)
  fibers(v, S, S, 150, 30, 0.13)
  // La bolsa usa el grano completo; los fondos, una versión más suave.
  for (const [name, strength] of [['papel', 1], ['papel-fondo', 0.5]]) {
    const px = Buffer.alloc(S * S * 4)
    v.forEach((value, i) => {
      const light = value > 0
      px.set(light ? [255, 252, 244] : [62, 48, 26], i * 4)
      px[i * 4 + 3] = Math.min(255, Math.abs(value) * (light ? 330 : 300) * strength)
    })
    const info = await sharp(px, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 20, alphaQuality: strength < 1 ? 50 : 38 }).toFile(`${OUT}${name}.webp`)
    console.log(name, Math.round(info.size / 1024), 'KB')
  }
}

// 2) Relieve de la bolsa: planos quebrados de papel arrugado y grano fino.
{
  const W = 768
  const H = 1152
  const v = new Float32Array(W * H)
  for (const [count, weight] of [[26, 1], [90, 0.55], [260, 0.24]]) {
    const cells = Array.from({ length: count }, () => ({ x: random() * W, y: random() * H, gx: random() - 0.5, gy: random() - 0.5, b: random() - 0.5 }))
    const size = Math.sqrt((W * H) / count)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let d1 = 1e9
        let d2 = 1e9
        let near
        for (const cell of cells) {
          const d = (cell.x - x) ** 2 + (cell.y - y) ** 2
          if (d < d1) [d2, d1, near] = [d1, d, cell]
          else if (d < d2) d2 = d
        }
        const ridge = Math.max(0, 1 - (Math.sqrt(d2) - Math.sqrt(d1)) / (size * 0.16))
        v[y * W + x] += weight * (((x - near.x) * near.gx + (y - near.y) * near.gy) / size + near.b * 0.25 + ridge * ridge * 0.3 * Math.sign(near.b))
      }
  }
  const soft = await sharp(Buffer.from(v.map((value) => 128 + value * 88).map((value) => Math.max(0, Math.min(255, value))).reduce((b, value, i) => ((b[i] = value), b), new Uint8Array(W * H))), { raw: { width: W, height: H, channels: 1 } }).blur(3.6).raw().toBuffer()
  const grain = noise(W, H, 1)
  const fiber = new Float32Array(W * H)
  fibers(fiber, W, H, 900, 26, 5)
  const out = Buffer.alloc(W * H)
  for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(255, soft[i] + grain[i] * 5 + fiber[i] * 1.6))
  // El último desenfoque evita escalones: el relieve se calcula con diferencias entre píxeles.
  const info = await sharp(out, { raw: { width: W, height: H, channels: 1 } })
    .blur(1.1).webp({ quality: 95 }).toFile(`${OUT}arrugas.webp`)
  console.log('arrugas', Math.round(info.size / 1024), 'KB')
}
