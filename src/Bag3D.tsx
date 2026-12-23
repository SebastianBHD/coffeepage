import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import type { Stage } from './bag'
import type { Coffee } from './coffees'
import { calm } from './motion'

const REST = -0.38

/** Bolsa en 3D que se gira arrastrando. Hasta que carga (o si no hay WebGL) se ve la foto, en la misma pose. */
export function Bag3D({ coffee, label, spin = false, scrollTurn = 0, priority = false }: { coffee: Coffee; label: string; spin?: boolean; scrollTurn?: number; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const pose = useRef({ turn: REST, drag: 0, velocity: 0, flip: 0, dragging: false, dirty: true })
  const current = useRef(coffee)
  const [live, setLive] = useState(false)

  useEffect(() => {
    let gone = false
    let frame = 0
    let visible = false
    const p = pose.current
    const element = box.current!
    const resize = new ResizeObserver(() => {
      stage.current?.resize(element.clientWidth, element.clientHeight)
      p.dirty = true
    })
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) frame = requestAnimationFrame(tick)
    })
    let last = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = stage.current
      if (!s) return
      if (!p.dragging && (p.velocity || p.drag)) {
        p.drag += p.velocity * dt
        p.velocity *= Math.exp(-3 * dt)
        // Al soltarla vuelve despacio a mostrar el frente, por el camino más corto.
        const home = Math.round(p.drag / (Math.PI * 2)) * Math.PI * 2
        p.drag += (home - p.drag) * (1 - Math.exp(-1.6 * dt))
        if (Math.abs(p.velocity) < 0.01 && Math.abs(home - p.drag) < 0.001) p.velocity = p.drag = 0
        p.dirty = true
      }
      const scroll = calm ? 0 : Math.min(1, scrollY / innerHeight) * scrollTurn
      const turn = p.turn + p.drag + p.flip + scroll
      // Solo se dibuja si algo cambió.
      if (!p.dirty && Math.abs(s.bag.object.rotation.y - turn) < 1e-4) return
      s.bag.object.rotation.y = turn
      s.render()
      p.dirty = false
    }
    import('./bag')
      // Si ya se desmontó no se crea nada: dos motores sobre el mismo lienzo se pisan entre sí.
      .then(({ createStage }) => (gone ? null : createStage(canvas.current!, current.current)))
      .then((created) => {
        if (!created) return
        if (gone) return created.dispose()
        stage.current = created
        created.bag.setCoffee(current.current)
        resize.observe(element)
        sight.observe(element)
        created.resize(element.clientWidth, element.clientHeight)
        created.bag.object.rotation.y = REST
        created.render()
        setLive(true)
        if (spin && !calm) gsap.fromTo(p, { turn: REST - Math.PI * 2 }, { turn: REST, duration: 1.7, ease: 'power3.out' })
      })
      .catch(() => {}) // Sin WebGL queda la foto.
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      sight.disconnect()
      gsap.killTweensOf(p)
      stage.current?.dispose()
      stage.current = null
    }
  }, [spin, scrollTurn])

  useEffect(() => {
    if (current.current === coffee) return
    current.current = coffee
    const p = pose.current
    const swap = () => {
      stage.current?.bag.setCoffee(coffee)
      p.dirty = true
    }
    if (calm || !stage.current) return swap()
    // Da media vuelta y cambia de bandera cuando el frente queda oculto.
    gsap.killTweensOf(p, 'flip')
    gsap
      .timeline()
      .fromTo(p, { flip: 0 }, { flip: Math.PI, duration: 0.3, ease: 'power2.in', onComplete: swap })
      .to(p, { flip: Math.PI * 2, duration: 0.42, ease: 'power2.out' })
      .set(p, { flip: 0 })
  }, [coffee])

  return (
    <div
      ref={box}
      className="bag3d"
      data-live={live}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        Object.assign(pose.current, { dragging: true, velocity: 0 })
      }}
      onPointerMove={(event) => {
        const p = pose.current
        if (!p.dragging) return
        const step = event.movementX * 0.011
        p.drag += step
        p.velocity = p.velocity * 0.6 + step * 60 * 0.4
        p.dirty = true
      }}
      onPointerUp={() => (pose.current.dragging = false)}
      onPointerCancel={() => (pose.current.dragging = false)}
    >
      <img src={`./bolsas/${coffee.slug}.webp`} width={900} height={1200} alt={label} draggable={false} fetchPriority={priority ? 'high' : undefined} />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  )
}
