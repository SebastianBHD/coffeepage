import { useSyncExternalStore } from 'react'
import { getCoffee, GRINDS, priceFor, SIZES, type Coffee, type Grind, type SizeId } from './coffees'

export const EVERY = ['Cada semana', 'Cada 2 semanas', 'Cada mes'] as const
export type Every = (typeof EVERY)[number]
export type Line = { slug: string; size: SizeId; grind: Grind; every: Every | null; count: number }

const KEY = 'lacorso-carrito'
const MAX = 20
export const FREE_SHIPPING = 1500
export const SHIPPING = 180
export const SUBSCRIBER_DISCOUNT = 0.1

export const lineKey = (line: Omit<Line, 'count'>) => [line.slug, line.size, line.grind, line.every ?? ''].join('|')
export const linePrice = (line: Line) => {
  const price = priceFor(getCoffee(line.slug)!, line.size)
  return (line.every ? Math.round((price * (1 - SUBSCRIBER_DISCOUNT)) / 10) * 10 : price) * line.count
}

/** Lo guardado puede venir de otra versión o estar dañado: solo se acepta lo que se reconoce. */
function restore(): Line[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(saved)) return []
    return saved.filter(
      (line): line is Line =>
        !!getCoffee(line?.slug) && SIZES.some((s) => s.id === line.size) && GRINDS.includes(line.grind) &&
        (line.every === null || EVERY.includes(line.every)) && Number.isInteger(line.count) && line.count > 0 && line.count <= MAX,
    )
  } catch {
    return []
  }
}

let lines = restore()
const listeners = new Set<() => void>()
function commit(next: Line[]) {
  lines = next
  try {
    localStorage.setItem(KEY, JSON.stringify(lines))
  } catch {
    // En modo privado puede fallar; el carrito sigue funcionando en memoria.
  }
  listeners.forEach((fn) => fn())
}
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
addEventListener('storage', (event) => {
  if (event.key !== KEY) return
  lines = restore()
  listeners.forEach((fn) => fn())
})

export const useCart = () => useSyncExternalStore(subscribe, () => lines)

export function addToCart(coffee: Coffee, options: Partial<Omit<Line, 'slug'>> = {}) {
  const line: Line = { slug: coffee.slug, size: '250', grind: 'En grano', every: null, count: 1, ...options }
  const key = lineKey(line)
  const found = lines.some((item) => lineKey(item) === key)
  commit(found ? lines.map((item) => (lineKey(item) === key ? { ...item, count: Math.min(MAX, item.count + line.count) } : item)) : [...lines, line])
}
export const setCount = (key: string, count: number) =>
  commit(count < 1 ? lines.filter((item) => lineKey(item) !== key) : lines.map((item) => (lineKey(item) === key ? { ...item, count: Math.min(MAX, count) } : item)))
export const emptyCart = () => commit([])

/* La ficha abierta vive en la dirección (?cafe=palermo): se puede compartir y el botón atrás la cierra. */
const routeListeners = new Set<() => void>()
const notify = () => routeListeners.forEach((fn) => fn())
addEventListener('popstate', notify)
const currentSlug = () => new URLSearchParams(location.search).get('cafe')
export const useOpenCoffee = () =>
  getCoffee(
    useSyncExternalStore((fn) => {
      routeListeners.add(fn)
      return () => void routeListeners.delete(fn)
    }, currentSlug),
  )
const urlFor = (slug: string | null) => {
  const url = new URL(location.href)
  if (slug) url.searchParams.set('cafe', slug)
  else url.searchParams.delete('cafe')
  return url
}
export function openCoffee(slug: string) {
  if (currentSlug()) history.replaceState(history.state, '', urlFor(slug))
  else history.pushState({ ficha: true }, '', urlFor(slug))
  notify()
}
export function closeCoffee() {
  if (!currentSlug()) return
  if (history.state?.ficha) return history.back()
  history.replaceState(null, '', urlFor(null))
  notify()
}
