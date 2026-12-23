import { useState, type FormEvent } from 'react'
import { getCoffee, money, SIZES } from './coffees'
import { emptyCart, FREE_SHIPPING, lineKey, linePrice, setCount, SHIPPING, useCart } from './store'
import { CLOSE, Dot, Icon, Sheet, Stepper } from './ui'

type Step = 'carrito' | 'datos' | 'listo'

export function CartSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lines = useCart()
  const [step, setStep] = useState<Step>('carrito')
  const [pickup, setPickup] = useState(false)
  const [name, setName] = useState('')
  const subtotal = lines.reduce((sum, line) => sum + linePrice(line), 0)
  const missing = Math.max(0, FREE_SHIPPING - subtotal)
  const shipping = pickup || !missing ? 0 : SHIPPING

  const close = () => {
    onClose()
    if (step !== 'carrito') setTimeout(() => setStep('carrito'), 350)
  }
  const confirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Demo: los datos no se envían ni se guardan en ningún lado.
    setName(String(new FormData(event.currentTarget).get('nombre')).trim().split(' ')[0])
    emptyCart()
    setStep('listo')
  }

  return (
    <Sheet open={open} onClose={close} className="cart" label="Carrito">
      <header>
        <h2>{step === 'carrito' ? 'Tu carrito' : step === 'datos' ? 'Entrega' : 'Pedido listo'}</h2>
        <button type="button" className="close" aria-label="Cerrar carrito" onClick={close}>
          <Icon d={CLOSE} />
        </button>
      </header>

      {step === 'listo' ? (
        <div className="cart-empty">
          <p className="lead">Gracias, {name}. Si esto fuera real, tu café ya estaría en el tostador.</p>
          <p>Es una tienda de demostración: no se cobró nada ni se guardaron tus datos.</p>
          <button type="button" className="button" onClick={close}>
            Volver a la tienda
            <Dot />
          </button>
        </div>
      ) : !lines.length ? (
        <div className="cart-empty">
          <p className="lead">Todavía no elegiste ningún café.</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              close()
              document.getElementById('tienda')?.scrollIntoView()
            }}
          >
            Ir a la tienda
            <Dot />
          </button>
        </div>
      ) : step === 'carrito' ? (
        <>
          <ul className="lines">
            {lines.map((line) => {
              const coffee = getCoffee(line.slug)!
              const key = lineKey(line)
              return (
                <li key={key}>
                  <img src={`./bolsas/${line.slug}.webp`} width={900} height={1200} alt="" />
                  <div>
                    <h3>{coffee.name}</h3>
                    <p>
                      {SIZES.find((s) => s.id === line.size)!.label}, {line.grind === 'En grano' ? 'en grano' : `molido para ${line.grind}`}
                      {line.every && <span className="tag">{line.every}</span>}
                    </p>
                    <Stepper count={line.count} onChange={(count) => setCount(key, count)} label={`Cantidad de ${coffee.name}`} />
                  </div>
                  <div className="line-end">
                    <span className="price">{money(linePrice(line))}</span>
                    <button type="button" className="link" aria-label={`Quitar ${coffee.name}`} onClick={() => setCount(key, 0)}>
                      Quitar
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
          <footer>
            <p>{missing ? `Te faltan ${money(missing)} para el envío gratis.` : 'El envío te sale gratis.'}</p>
            <progress value={Math.min(subtotal, FREE_SHIPPING)} max={FREE_SHIPPING} aria-label="Avance hacia el envío gratis" />
            <p className="total">
              Subtotal <span className="price">{money(subtotal)}</span>
            </p>
            <button type="button" className="button" onClick={() => setStep('datos')}>
              Seguir con la entrega
              <Dot />
            </button>
          </footer>
        </>
      ) : (
        <form onSubmit={confirm} className="checkout">
          <p className="notice">Tienda de demostración. No se cobra ni se guarda nada: podés inventar los datos.</p>
          <label>
            Nombre
            <input name="nombre" autoComplete="name" required />
          </label>
          <label>
            Correo
            <input name="correo" type="email" autoComplete="email" required />
          </label>
          <div className="choice">
            <div>
              <label>
                <input type="radio" name="entrega" checked={!pickup} onChange={() => setPickup(false)} />
                <span>
                  Envío <small>{missing ? money(SHIPPING) : 'Gratis'}</small>
                </span>
              </label>
              <label>
                <input type="radio" name="entrega" checked={pickup} onChange={() => setPickup(true)} />
                <span>
                  Retiro en el local <small>Gratis</small>
                </span>
              </label>
            </div>
          </div>
          {!pickup && (
            <label>
              Dirección
              <input name="direccion" autoComplete="street-address" required />
            </label>
          )}
          <footer>
            <p className="total">
              Total <span className="price">{money(subtotal + shipping)}</span>
            </p>
            <button className="button">
              Confirmar pedido
              <Dot />
            </button>
            <button type="button" className="link" onClick={() => setStep('carrito')}>
              Volver al carrito
            </button>
          </footer>
        </form>
      )}
    </Sheet>
  )
}
