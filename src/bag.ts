import {
  BufferGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, Texture, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLORS, type Coffee } from './coffees'
import { drawLabel } from './label'

const W = 0.66 // medio ancho
const H = 2.06
const D = 0.31 // media profundidad en la base
const TEETH = 44 // dientes del corte superior

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const bump = (x: number, width: number) => Math.exp(-((x / width) ** 2))
/** Media profundidad según la altura: base cuadrada, hombros que se cierran y sello plano arriba. */
const depth = (v: number) => D * (0.88 + 0.12 * smooth(0, 0.07, v)) * (1 - smooth(0.5, 0.9, v)) + 0.012
/** Al cerrarse, el papel se ensancha un poco. */
const half = (v: number) => W * (0.985 + 0.015 * smooth(0, 0.05, v) - 0.03 * Math.sin(Math.min(1, v / 0.85) * Math.PI)) + (D - depth(v)) * 0.08

/** Pliegues grandes del papel, fijos para que todas las bolsas compartan forma. El grano fino va en el relieve. */
function crease(x: number, v: number, side: number) {
  const neck = smooth(0.56, 0.74, v) * (1 - smooth(0.86, 0.915, v))
  // Al apretar el cuello se forman pliegues que bajan en diagonal desde las esquinas.
  const slope = 0.92 - (0.91 - v) * 2.3
  const folds =
    -0.05 * bump(x - slope - 0.03 * side, 0.07) - 0.045 * bump(x + slope + 0.05, 0.06) +
    0.03 * bump(x - slope + 0.19, 0.09) + 0.026 * bump(x + slope - 0.16, 0.08) -
    0.022 * bump(x - 0.12 * side + (v - 0.8) * 0.9, 0.05)
  // El peso del café marca bultos suaves en el cuerpo y quiebra el papel junto a la base.
  const body = smooth(0.03, 0.16, v) * (1 - smooth(0.52, 0.72, v))
  const lumps = Math.sin(x * 3.1 + v * 9 + side) * Math.sin(v * 13 - x * 2.2) * 0.011 + Math.sin(x * 7.3 - v * 21 + side * 2) * 0.0035
  const foot = (1 - smooth(0, 0.13, v)) * (Math.sin(x * 5 + side * 1.7 + v * 30) * 0.012 - 0.014 * bump(x - 0.42 * side, 0.12))
  return folds * neck + lumps * body + foot
}
/** Oscurecimiento en rincones y contra el piso, donde llega menos luz. */
const shade = (x: number, v: number) =>
  (0.7 + 0.3 * smooth(0, 0.11, v)) * (1 - 0.3 * bump(v - 0.915, 0.022)) * (1 - 0.13 * smooth(0.86, 1, Math.abs(x)) * smooth(0.1, 0.3, v)) * (1 - 0.1 * smooth(0.6, 0.84, v) * (1 - smooth(0.86, 0.9, v)))

function grid(nx: number, ny: number, point: (u: number, v: number) => [number, number, number], flip = false, light: (u: number, v: number) => number = () => 1) {
  const position: number[] = []
  const uv: number[] = []
  const color: number[] = []
  const index: number[] = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      position.push(...point(i / nx, j / ny))
      uv.push(i / nx, j / ny)
      const l = light(i / nx, j / ny)
      color.push(l, l * (0.985 + 0.015 * l), l * (0.95 + 0.05 * l))
    }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i
      const b = a + 1
      const c = a + nx + 1
      const d = c + 1
      if (flip) index.push(a, c, b, b, c, d)
      else index.push(a, b, c, b, d, c)
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** El borde superior está cortado en zigzag. */
const zigzag = (u: number, v: number) => (v > 0.995 ? Math.abs(((u * TEETH) % 1) - 0.5) * 0.026 : 0)

const face = (side: 1 | -1) =>
  grid(
    TEETH * 2,
    96,
    (u, v) => {
      const x = (u * 2 - 1) * side
      // La cara se abomba hacia el centro, llena de café.
      const belly = 0.075 * (1 - x * x) * smooth(0.0, 0.26, v) * (1 - smooth(0.56, 0.84, v))
      const z = depth(v) + belly + crease(x, v, side) * (1 - x ** 4)
      // Los pliegues nunca se hunden más que el fuelle que queda detrás.
      const inside = x ** 4 > 0.999 ? 0 : depth(v) * 0.62 + 0.004
      return [x * half(v), v * H + zigzag(u, v), Math.max(z, inside) * side]
    },
    false,
    (u, v) => shade(u * 2 - 1, v),
  )

const gusset = (side: 1 | -1) =>
  grid(
    24,
    96,
    (u, v) => {
      const k = u * 2 - 1
      const fold = (1 - Math.abs(k) ** 1.2) * (0.035 + 0.27 * smooth(0.22, 0.85, v)) + Math.sin(k * 5 + v * 16) * 0.006 * smooth(0, 0.2, v) * (1 - Math.abs(k))
      return [side * (half(v) - fold), v * H * 0.985, k * depth(v) * (1 - 0.72 * smooth(0.48, 0.7, v) * (1 - k * k))]
    },
    side === 1,
    // El fuelle se hunde: cuanto más adentro, menos luz.
    (u, v) => shade(0, v) * (1 - 0.5 * (1 - Math.abs(u * 2 - 1)) * smooth(0.2, 0.8, v)),
  )

/** Costura termosellada que recorre cada arista vertical. */
const seam = (x: 1 | -1, z: 1 | -1) =>
  grid(
    1,
    72,
    (u, t) => {
      const v = t * 0.9
      const wave = Math.sin(v * 19 + x * 2 + z) * 0.003
      return [x * (half(v) - 0.004 + u * 0.026), v * H + 0.004, z * (depth(v) + 0.002 + u * 0.004 + wave * u)]
    },
    x * z < 0,
    (u, v) => shade(0.5, v * 0.9) * (1 - 0.1 * u),
  )

function paint(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Válvula de desgasificación: disco plástico con aro y cinco orificios. */
const valveTexture = () =>
  paint(128, (c) => {
    c.fillStyle = '#d9ccb4'
    c.fillRect(0, 0, 128, 128)
    c.lineWidth = 5
    c.strokeStyle = '#b9aa8d'
    c.beginPath()
    c.arc(64, 64, 40, 0, 7)
    c.stroke()
    c.fillStyle = '#4b4436'
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      c.arc(64 + (i ? Math.cos((i * Math.PI) / 2) * 17 : 0), 64 + (i ? Math.sin((i * Math.PI) / 2) * 17 : 0), 4.4, 0, 7)
      c.fill()
    }
  })

/** Sombra de contacto sobre el piso, ya desenfocada. */
const shadowTexture = () =>
  paint(256, (c) => {
    for (const [blur, w, h, alpha] of [[13, 140, 86, 0.36], [6, 132, 76, 0.46]]) {
      c.filter = `blur(${blur}px)`
      c.fillStyle = `rgb(48 38 22 / ${alpha})`
      c.fillRect(128 - w / 2, 128 - h / 2, w, h)
    }
  })

export type Paper = { relief: Texture; grain: HTMLImageElement }

export function createBag(paper: Paper) {
  const group = new Group()
  const material = (color = '#ffffff') =>
    new MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, side: DoubleSide, vertexColors: true, bumpMap: paper.relief, bumpScale: 6 })
  const front = material()
  const plain = material(COLORS.arena)
  const olive = material(COLORS.oliva)
  const plastic = new MeshStandardMaterial({ color: '#23271f', roughness: 0.42, metalness: 0.05 })
  group.add(
    new Mesh(face(1), front), new Mesh(face(-1), plain), new Mesh(gusset(1), olive), new Mesh(gusset(-1), olive),
    ...([1, -1] as const).flatMap((x) => ([1, -1] as const).map((z) => new Mesh(seam(x, z), plain))),
    new Mesh(grid(1, 1, (u, v) => [(u * 2 - 1) * half(0), 0.004, (v * 2 - 1) * depth(0)], false, () => 0.4), olive),
  )
  // Cierre: una tira que abraza el borde y dobla sus puntas hacia adelante.
  const y = H * 0.942
  const long = half(0.94) + 0.05
  const strip = new Mesh(new RoundedBoxGeometry(long * 2, 0.074, 0.05, 3, 0.012), plastic)
  strip.position.set(0, y, 0)
  group.add(strip)
  for (const side of [1, -1]) {
    const wing = new Mesh(new RoundedBoxGeometry(0.2, 0.07, 0.014, 3, 0.006), plastic)
    wing.position.set(side * (long - 0.098), y - 0.002, 0.036)
    wing.rotation.set(0, side * -0.05, side * 0.02)
    group.add(wing)
  }
  const rim = new MeshStandardMaterial({ color: '#cfc1a6', roughness: 0.5 })
  const valve = new Mesh(new CylinderGeometry(0.047, 0.051, 0.014, 40), [rim, new MeshStandardMaterial({ map: valveTexture(), roughness: 0.5 }), rim])
  valve.rotation.x = Math.PI / 2 - 0.1
  valve.position.set(0, H * 0.862, depth(0.862) + 0.012)
  group.add(valve)
  group.position.y = -H / 2

  const floor = new Mesh(new PlaneGeometry(2.6, 2.05), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -H / 2 - 0.002
  floor.renderOrder = -1

  const holder = new Group()
  holder.add(floor, group)
  const textures = new Map<string, CanvasTexture>()
  return {
    object: holder,
    setCoffee(coffee: Coffee) {
      let texture = textures.get(coffee.slug)
      if (!texture) {
        texture = new CanvasTexture(drawLabel(coffee, paper.grain))
        texture.colorSpace = SRGBColorSpace
        texture.anisotropy = 8
        textures.set(coffee.slug, texture)
      }
      front.map = texture
      front.needsUpdate = true
    },
    dispose() {
      textures.forEach((texture) => texture.dispose())
      holder.traverse((node) => {
        if (!(node instanceof Mesh)) return
        node.geometry.dispose()
        for (const m of [node.material].flat()) {
          if (m.map && m !== front) m.map.dispose()
          m.dispose()
        }
      })
    },
  }
}

async function loadPaper(): Promise<Paper> {
  const image = (src: string) =>
    new Promise<HTMLImageElement>((done, fail) => {
      const element = new Image()
      element.onload = () => done(element)
      element.onerror = fail
      element.src = src
    })
  const [relief, grain] = await Promise.all([image('./texturas/arrugas.webp'), image('./texturas/papel.webp')])
  const texture = new Texture(relief)
  texture.anisotropy = 8
  texture.needsUpdate = true
  return { relief: texture, grain }
}

/** Escena mínima: una bolsa, luz de ventana y fondo transparente. */
export async function createStage(canvas: HTMLCanvasElement, coffee: Coffee) {
  const [paper] = await Promise.all([loadPaper(), document.fonts.load('800 100px "Archivo Variable"'), document.fonts.load('500 34px "Archivo Variable"')])
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = NoToneMapping
  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.34
  pmrem.dispose()
  // Luz de ventana, rasante para que se lean los pliegues, y un relleno suave del otro lado.
  const key = new DirectionalLight('#fff3df', 1.45)
  key.position.set(-3.6, 2.2, 2.6)
  const fill = new DirectionalLight('#e8eddc', 0.42)
  fill.position.set(3, 0.6, 4)
  scene.add(key, fill, new HemisphereLight('#ffffff', '#a89a80', 0.4))
  const camera = new PerspectiveCamera(24, 1, 0.1, 30)
  const bag = createBag(paper)
  bag.setCoffee(coffee)
  scene.add(bag.object)
  return {
    bag,
    resize(width: number, height: number, ratio = Math.min(devicePixelRatio, 2)) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      // La bolsa entra completa también en recuadros angostos.
      const distance = 6.25 * Math.max(1, 0.78 / camera.aspect)
      camera.position.set(0, distance * 0.15, distance)
      camera.lookAt(0, -0.03, 0)
      camera.updateProjectionMatrix()
    },
    render: () => renderer.render(scene, camera),
    dispose() {
      bag.dispose()
      paper.relief.dispose()
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
export type Stage = Awaited<ReturnType<typeof createStage>>
