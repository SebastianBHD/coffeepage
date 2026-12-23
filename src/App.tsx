import { useEffect, useState } from 'react'
import { Bag3D } from './Bag3D'
import { CartSheet } from './Cart'
import { coffees, money, priceFor } from './coffees'
import { Photo, Ribbon } from './motion'
import { ProductSheet } from './Product'
import { Shop } from './Shop'
import { addToCart, closeCoffee, EVERY, SUBSCRIBER_DISCOUNT, useCart, useOpenCoffee, type Every } from './store'
import { Choice, CLOSE, Dot, Icon, Stepper } from './ui'

const LINKS = [
  ['#tienda', 'Tienda'],
  ['#recorrido', 'Recorrido'],
  ['#suscripcion', 'Suscripción'],
  ['#cafeteria', 'Cafetería'],
]

function Header({ onCart }: { onCart: () => void }) {
  const [menu, setMenu] = useState(false)
  const count = useCart().reduce((sum, line) => sum + line.count, 0)
  return (
    <header className="top" data-menu={menu}>
      <a className="logo" href="#inicio" onClick={() => setMenu(false)}>
        Lacorso
      </a>
      <nav id="menu" aria-label="Principal">
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setMenu(false)}>
            {label}
          </a>
        ))}
      </nav>
      <button type="button" className="cart-button" data-cart onClick={onCart} aria-label={`Abrir carrito, ${count === 1 ? '1 producto' : `${count} productos`}`}>
        Carrito <span data-full={count > 0}>{count}</span>
      </button>
      <button type="button" className="menu-button" aria-expanded={menu} aria-controls="menu" aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setMenu(!menu)}>
        <Icon d={menu ? CLOSE : 'M4 8h16M4 16h16'} />
      </button>
    </header>
  )
}

function Hero() {
  return (
    <section id="inicio" className="hero">
      <div className="hero-text">
        <h1>Montevideo se despierta.</h1>
        <p className="lead">Café de seis orígenes, tostado cada semana y con nombre de barrio.</p>
        <a className="button" href="#tienda">
          Elegí tu café
          <Dot />
        </a>
      </div>
      <Bag3D coffee={coffees[0]} label="Bolsa de café Lacorso Palermo" spin scrollTurn={1.1} priority />
    </section>
  )
}

const JOURNEY: { photo: string; large?: number; width: number; height: number; alt: string; title: string; text: string }[] = [
  { photo: 'cerezas', width: 960, height: 1200, alt: 'Manos sosteniendo cerezas de café rojas y maduras', title: 'Cosecha', text: 'Se juntan a mano, solo las cerezas maduras.' },
  { photo: 'secado', width: 960, height: 640, alt: 'Una mano revuelve granos de café mientras se secan', title: 'Secado', text: 'Los granos pasan días al sol, y alguien los da vuelta cada hora.' },
  { photo: 'tueste', large: 2000, width: 960, height: 640, alt: 'Bolsa de arpillera llena de granos de café recién tostados', title: 'Tueste', text: 'Tostamos los lunes. Lo que comprás no llega a tener dos semanas.' },
  { photo: 'taza', large: 2000, width: 1024, height: 683, alt: 'Una persona prepara cuatro cafés de filtro en la barra', title: 'Taza', text: 'El último paso es tuyo. O nuestro, si pasás por el local.' },
]

function Journey() {
  return (
    <section id="recorrido" className="journey" aria-labelledby="recorrido-titulo">
      <Ribbon
        start="top 70%"
        end="bottom 75%"
        points={(w, h) =>
          w < 760
            ? [[w * 0.75, -40], [w * 0.2, h * 0.24], [w * 0.85, h * 0.46], [w * 0.15, h * 0.68], [w * 0.7, h + 60]]
            : [[w * 0.62, -60], [w * 0.26, h * 0.26], [w * 0.74, h * 0.46], [w * 0.3, h * 0.72], [w * 0.55, h + 80]]
        }
      />
      <h2 id="recorrido-titulo">Del árbol a tu taza</h2>
      <ol>
        {JOURNEY.map((stop) => (
          <li key={stop.photo}>
            <Photo name={stop.photo} large={stop.large} width={stop.width} height={stop.height} alt={stop.alt} sizes="(min-width: 760px) 45vw, 90vw" />
            <h3>{stop.title}</h3>
            <p>{stop.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Subscription({ onAdded }: { onAdded: () => void }) {
  const [slug, setSlug] = useState(coffees[0].slug)
  const [every, setEvery] = useState<Every>('Cada 2 semanas')
  const [count, setCount] = useState(2)
  const at = coffees.findIndex((coffee) => coffee.slug === slug)
  const coffee = coffees[at]
  const total = Math.round((priceFor(coffee, '250') * (1 - SUBSCRIBER_DISCOUNT)) / 10) * 10 * count
  return (
    <section id="suscripcion" className="subscription" aria-labelledby="suscripcion-titulo">
      <div className="pair" aria-hidden="true">
        <img key={`b${slug}`} src={`./bolsas/${coffees[(at + 3) % coffees.length].slug}.webp`} width={900} height={1200} alt="" loading="lazy" />
        <img key={slug} src={`./bolsas/${slug}.webp`} width={900} height={1200} alt="" loading="lazy" />
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          addToCart(coffee, { every, count })
          onAdded()
        }}
      >
        <h2 id="suscripcion-titulo">Que nunca falte café.</h2>
        <p className="lead">Elegís el café y cada cuánto. Pagás un 10 % menos y lo pausás cuando quieras.</p>
        <Choice legend="Café" value={slug} onChange={setSlug} options={coffees.map((c) => ({ id: c.slug, label: c.name }))} />
        <Choice legend="Frecuencia" value={every} onChange={setEvery} options={EVERY.map((id) => ({ id, label: id }))} />
        <div className="detail-buy">
          <Stepper count={count} onChange={setCount} label="Bolsas de 250 g por entrega" />
          <button className="button light">
            Suscribirme <span className="price">{money(total)}</span>
            <Dot />
          </button>
        </div>
        <p className="summary">
          {count === 1 ? '1 bolsa' : `${count} bolsas`} de 250 g de {coffee.name}, {every.toLowerCase()}.
        </p>
      </form>
    </section>
  )
}

const MENU: [string, [string, number][]][] = [
  ['Con espresso', [['Espresso', 130], ['Cortado', 150], ['Americano', 150], ['Capuchino', 190], ['Flat white', 200], ['Mocaccino', 220], ['Affogato', 250]]],
  ['De filtro y fríos', [['V60 del día', 220], ['Prensa para dos', 290], ['Cold brew', 210], ['Tónica con espresso', 240]]],
  ['Para acompañar', [['Medialuna', 90], ['Budín de naranja', 160], ['Tostado de jamón y queso', 260]]],
]

/** Hora de Montevideo, sin importar desde dónde se mire la página. */
function isOpen() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Montevideo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date())
  const get = (type: string) => parts.find((part) => part.type === type)!.value
  const weekend = ['Sat', 'Sun'].includes(get('weekday'))
  const hour = Number(get('hour'))
  return weekend ? hour >= 9 && hour < 21 : hour >= 8 && hour < 20
}

function Cafe() {
  return (
    <section id="cafeteria" className="cafe" aria-labelledby="cafeteria-titulo">
      <Photo name="local" large={2400} width={1024} height={900} alt="Interior de la cafetería, con barra de madera, lámparas de mimbre y muchas plantas" sizes="(min-width: 960px) 45vw, 100vw" />
      <div className="cafe-text">
        <h2 id="cafeteria-titulo">Pasá por el local</h2>
        <p className="lead">
          {isOpen() ? 'Ahora estamos abiertos.' : 'Ahora estamos cerrados.'} Lunes a viernes de 8 a 20, sábados y domingos de 9 a 21.
        </p>
        <div className="menus">
          {MENU.map(([group, items]) => (
            <div key={group} className="menu">
              <h3>{group}</h3>
              <ul>
                {items.map(([name, price]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <span className="price">{money(price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function App() {
  const [cart, setCart] = useState(false)
  const coffee = useOpenCoffee()
  useEffect(() => {
    document.title = coffee ? `${coffee.name}, café de ${coffee.country} | Lacorso` : 'Lacorso | Café con nombre de barrio'
  }, [coffee])
  const added = () => {
    closeCoffee()
    setCart(true)
  }
  return (
    <>
      <a className="skip" href="#tienda">
        Ir a la tienda
      </a>
      <Header onCart={() => setCart(true)} />
      <main>
        <div className="corso">
          <Ribbon
            intro={0.62}
            start="top top"
            end="+=70%"
            points={(w, h) => {
              const hero = Math.min(h, innerHeight * 0.9, 790)
              return w < 760
                ? [[w * 1.15, hero * 0.36], [w * 0.55, hero * 0.6], [w * 0.08, hero * 0.8], [w * 0.35, hero * 0.95], [w * 1.2, hero * 0.9]]
                : [[w * 1.08, hero * 0.02], [w * 0.8, hero * 0.36], [w * 0.52, hero * 0.86], [w * 0.2, hero * 0.93], [w * 0.1, hero * 1.12], [w * 0.5, hero * 1.2], [w * 1.08, hero * 1.08]]
            }}
          />
          <Hero />
          <Shop />
        </div>
        <Journey />
        <Subscription onAdded={added} />
        <Cafe />
      </main>
      <footer className="bottom">
        <p className="logo">Lacorso</p>
        <nav aria-label="Pie de página">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <p>
          Proyecto de portfolio de <a href="https://sebastianbritos.vercel.app">Sebastian Britos</a>. Lacorso no existe y esta tienda no vende café de verdad.
        </p>
      </footer>
      <ProductSheet coffee={coffee} onAdded={added} />
      <CartSheet open={cart} onClose={() => setCart(false)} />
    </>
  )
}
