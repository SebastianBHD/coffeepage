import { useRef, useState } from 'react'
import { Bag3D } from './Bag3D'
import { coffees, GRINDS, money, priceFor, SIZES, type Coffee, type Grind, type SizeId } from './coffees'
import { addToCart, closeCoffee, openCoffee } from './store'
import { CLOSE, Dot, Icon, PLUS, Sheet, Stepper, Choice } from './ui'

function Detail({ coffee, onAdded }: { coffee: Coffee; onAdded: () => void }) {
  const [size, setSize] = useState<SizeId>('250')
  const [grind, setGrind] = useState<Grind>('En grano')
  const [count, setCount] = useState(1)
  const at = coffees.indexOf(coffee)
  const step = (by: number) => openCoffee(coffees[(at + by + coffees.length) % coffees.length].slug)

  return (
    <div className="detail">
      <div className="detail-stage">
        <Bag3D coffee={coffee} label={`Bolsa de café ${coffee.name}`} priority />
        <div className="detail-nav">
          <button type="button" aria-label="Café anterior" onClick={() => step(-1)}>
            <Icon d="M15 5l-7 7 7 7" />
          </button>
          <button type="button" aria-label="Café siguiente" onClick={() => step(1)}>
            <Icon d="M9 5l7 7-7 7" />
          </button>
        </div>
      </div>
      <form
        className="detail-info"
        onSubmit={(event) => {
          event.preventDefault()
          addToCart(coffee, { size, grind, count })
          onAdded()
        }}
      >
        <h2>{coffee.name}</h2>
        <p className="lead">{coffee.story}</p>
        <dl>
          <div>
            <dt>Origen</dt>
            <dd>
              {coffee.country}, {coffee.region}
            </dd>
          </div>
          <div>
            <dt>Notas</dt>
            <dd>{coffee.notes.join(', ')}</dd>
          </div>
          <div>
            <dt>Tueste</dt>
            <dd>{coffee.roast}</dd>
          </div>
          <div>
            <dt>Altura</dt>
            <dd>{coffee.altitude}</dd>
          </div>
          <div>
            <dt>Proceso</dt>
            <dd>{coffee.process}</dd>
          </div>
          <div>
            <dt>Va bien en</dt>
            <dd>{coffee.methods.join(', ')}</dd>
          </div>
        </dl>
        <Choice legend="Tamaño" value={size} onChange={setSize} options={SIZES.map((s) => ({ id: s.id, label: s.label, detail: money(priceFor(coffee, s.id)) }))} />
        <Choice legend="Molienda" value={grind} onChange={setGrind} options={GRINDS.map((id) => ({ id, label: id }))} />
        <div className="detail-buy">
          <Stepper count={count} onChange={setCount} label="Cantidad" />
          <button className="button">
            Agregar <span className="price">{money(priceFor(coffee, size) * count)}</span>
            <Dot d={PLUS} />
          </button>
        </div>
      </form>
    </div>
  )
}

export function ProductSheet({ coffee, onAdded }: { coffee: Coffee | undefined; onAdded: () => void }) {
  // Se conserva el último café mientras el diálogo se cierra.
  const last = useRef(coffee)
  if (coffee) last.current = coffee
  return (
    <Sheet open={!!coffee} onClose={closeCoffee} className="product-sheet" label={last.current ? `Café ${last.current.name}` : 'Café'}>
      <button type="button" className="close" aria-label="Cerrar" onClick={closeCoffee}>
        <Icon d={CLOSE} />
      </button>
      {coffee && <Detail coffee={coffee} onAdded={onAdded} />}
    </Sheet>
  )
}
