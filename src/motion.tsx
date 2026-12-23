import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

gsap.registerPlugin(ScrollTrigger)
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Curva suave que pasa por todos los puntos (Catmull-Rom a Bézier). */
function curve(points: [number, number][]) {
  let d = `M${points[0]}`
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]
    d += `C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2}`
  }
  return d
}

type Points = (width: number, height: number) => [number, number][]

/**
 * La cinta del corso: recorre la sección por detrás del contenido y se dibuja con el scroll.
 * `intro` es la parte que se ve apenas carga la página.
 */
export function Ribbon({ points, intro = 0, start, end }: { points: Points; intro?: number; start: string; end: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  const [box, setBox] = useState([0, 0])

  useLayoutEffect(() => {
    const parent = svg.current!.parentElement!
    const observer = new ResizeObserver(() => setBox([parent.clientWidth, parent.clientHeight]))
    observer.observe(parent)
    return () => observer.disconnect()
  }, [])

  const ready = box[0] > 0
  useEffect(() => {
    if (!ready || calm) return
    const line = path.current!
    const state = { load: 0, scroll: 0 }
    const draw = () => {
      line.style.strokeDashoffset = String(1 - (state.load * intro + state.scroll * (1 - intro)))
    }
    draw()
    const context = gsap.context(() => {
      if (intro) gsap.to(state, { load: 1, duration: 1.25, delay: 0.1, ease: 'power3.out', onUpdate: draw })
      gsap.to(state, { scroll: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: svg.current!.parentElement, start, end, scrub: 0.6 } })
    })
    return () => context.revert()
  }, [ready, intro, start, end])

  const width = Math.min(150, Math.max(58, box[0] * 0.1))
  return (
    <svg ref={svg} className="ribbon" width={box[0]} height={box[1]} aria-hidden="true">
      {ready && <path ref={path} d={curve(points(box[0], box[1]))} pathLength={1} strokeWidth={width} style={calm ? undefined : { strokeDasharray: 1, strokeDashoffset: 1 }} />}
    </svg>
  )
}

/** Foto que se destapa una vez y se desliza apenas dentro de su marco. */
/** `large` es el ancho real del archivo grande, para que el navegador elija bien. */
export function Photo({ name, alt, width, height, sizes, large = 960 }: { name: string; alt: string; width: number; height: number; sizes: string; large?: number }) {
  const frame = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (calm) return
    const context = gsap.context(() => {
      const image = frame.current!.firstElementChild
      gsap.fromTo(image, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: frame.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    })
    return () => context.revert()
  }, [])
  return (
    <div ref={frame} className="photo" style={{ aspectRatio: `${width} / ${height}` }}>
      <img src={`./fotos/${name}-l.webp`} srcSet={`./fotos/${name}-s.webp ${Math.min(1000, large)}w, ./fotos/${name}-l.webp ${large}w`} sizes={sizes} width={width} height={height} alt={alt} loading="lazy" decoding="async" />
    </div>
  )
}

/** Una copia de la bolsa vuela hasta el carrito al agregarla. */
export function flyToCart(from: Element | null) {
  const target = document.querySelector('[data-cart]')
  if (!from || !target || calm) return
  const a = from.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  if (!a.width) return
  const ghost = from.cloneNode() as HTMLElement
  ghost.removeAttribute('id')
  Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', zIndex: '90', pointerEvents: 'none' })
  // Dentro de la ficha hay que volar por encima del diálogo.
  ;(from.closest('dialog') ?? document.body).append(ghost)
  const x = b.left + b.width / 2 - (a.left + a.width / 2)
  const y = b.top + b.height / 2 - (a.top + a.height / 2)
  ghost
    .animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x * 0.45}px, ${y * 0.75 - 40}px) scale(.55) rotate(-8deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x}px, ${y}px) scale(.06) rotate(10deg)`, opacity: 0.6 },
      ],
      { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' },
    )
    .finished.finally(() => {
      ghost.remove()
      target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' })
    })
}
