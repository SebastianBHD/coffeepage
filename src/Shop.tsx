import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { coffees, money, type Coffee, type Method, type Roast } from './coffees'
import { calm, flyToCart } from './motion'
import { addToCart, openCoffee } from './store'
import { ARROW, Dot, PLUS } from './ui'

const ROASTS: Roast[] = ['Claro', 'Medio', 'Medio oscuro']
const METHODS: Method[] = ['Espresso', 'Moka', 'V60', 'Prensa']
const FRAMES = 12

function Product({ coffee, onAdd }: { coffee: Coffee; onAdd: (coffee: Coffee) => void }) {
  const image = useRef<HTMLImageElement>(null)
  const sprite = useRef<HTMLSpanElement>(null)
  const loaded = useRef(false)
  const load = () => {
    if (loaded.current || calm) return
    loaded.current = true
    const source = new Image()
    source.onload = () => {
      if (!sprite.current) return
      sprite.current.style.backgroundImage = `url("${source.src}")`
      sprite.current.dataset.ready = ''
    }
    source.src = `./bolsas/${coffee.slug}-giro.webp`
  }
  return (
    <li
      className="product"
      style={{ viewTransitionName: `cafe-${coffee.slug}` }}
      onPointerEnter={(event) => event.pointerType === 'mouse' && load()}
      // Mover el mouse sobre la bolsa la hace girar.
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse' || !sprite.current) return
        const box = event.currentTarget.getBoundingClientRect()
        const frame = Math.min(FRAMES - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * FRAMES)))
        sprite.current.style.backgroundPositionX = `${(((frame + FRAMES / 2) % FRAMES) / (FRAMES - 1)) * 100}%`
      }}
    >
      <span className="product-image">
        <img ref={image} src={`./bolsas/${coffee.slug}.webp`} width={900} height={1200} alt="" loading="lazy" />
        <span ref={sprite} className="turn" />
      </span>
      <h3>
        {/* El enlace se extiende sobre toda la tarjeta desde el CSS. */}
        <a
          href={`?cafe=${coffee.slug}`}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return
            event.preventDefault()
            openCoffee(coffee.slug)
          }}
        >
          {coffee.name}
        </a>
      </h3>
      <p className="notes">
        {coffee.notes.join(' y ').toLowerCase()}. Tueste {coffee.roast.toLowerCase()}.
      </p>
      <p className="cost">
        <span className="price">{money(coffee.price)}</span> <small>250 g</small>
      </p>
      <button
        type="button"
        className="add"
        aria-label={`Agregar ${coffee.name}, 250 g en grano`}
        onClick={() => {
          onAdd(coffee)
          flyToCart(image.current)
        }}
      >
        Agregar
        <Dot d={PLUS} />
      </button>
    </li>
  )
}

export function Shop() {
  const [roast, setRoast] = useState<Roast | null>(null)
  const [method, setMethod] = useState<Method | null>(null)
  const [message, setMessage] = useState('')
  const list = coffees.filter((coffee) => (!roast || coffee.roast === roast) && (!method || coffee.methods.includes(method)))
  // Las bolsas se reacomodan en su lugar en vez de saltar.
  const change = (update: () => void) => ('startViewTransition' in document && !calm ? void document.startViewTransition(() => flushSync(update)) : update())

  return (
    <section id="tienda" className="shop" aria-labelledby="tienda-titulo">
      <header>
        <h2 id="tienda-titulo">Seis barrios, seis cafés</h2>
        <div className="filters">
          <div role="group" aria-labelledby="f-tueste">
            <span id="f-tueste">Tueste</span>
            {ROASTS.map((id) => (
              <button key={id} type="button" aria-pressed={roast === id} onClick={() => change(() => setRoast(roast === id ? null : id))}>
                {id}
              </button>
            ))}
          </div>
          <div role="group" aria-labelledby="f-metodo">
            <span id="f-metodo">Preparación</span>
            {METHODS.map((id) => (
              <button key={id} type="button" aria-pressed={method === id} onClick={() => change(() => setMethod(method === id ? null : id))}>
                {id}
              </button>
            ))}
          </div>
        </div>
      </header>
      {list.length ? (
        <ul className="products">
          {list.map((coffee) => (
            <Product
              key={coffee.slug}
              coffee={coffee}
              onAdd={() => {
                addToCart(coffee)
                setMessage(`${coffee.name} agregado al carrito`)
              }}
            />
          ))}
        </ul>
      ) : (
        <div className="none">
          <p>No tenemos un tueste {roast?.toLowerCase()} para {method}.</p>
          <button type="button" className="button" onClick={() => change(() => (setRoast(null), setMethod(null)))}>
            Ver todos los cafés
            <Dot d={ARROW} />
          </button>
        </div>
      )}
      <p className="sr" role="status">
        {message}
      </p>
    </section>
  )
}
