import { useEffect, useId, useRef, type ReactNode } from 'react'

export const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" aria-hidden="true">
    <path d={d} />
  </svg>
)
export const ARROW = 'M6 12h12M13 7l5 5-5 5'
export const PLUS = 'M12 6v12M6 12h12'
/** Círculo del botón: al pasar el mouse crece hasta teñirlo entero. */
export const Dot = ({ d = ARROW }: { d?: string }) => (
  <span className="dot">
    <Icon d={d} />
  </span>
)
export const CLOSE = 'M6 6l12 12M18 6L6 18'

export function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: readonly { id: T; label: string; detail?: string }[]; value: T; onChange: (id: T) => void }) {
  const name = useId()
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map((option) => (
          <label key={option.id}>
            <input type="radio" name={name} checked={value === option.id} onChange={() => onChange(option.id)} />
            <span>
              {option.label}
              {option.detail && <small>{option.detail}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Stepper({ count, onChange, label, min = 1 }: { count: number; onChange: (count: number) => void; label: string; min?: number }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Quitar uno" disabled={count <= min} onClick={() => onChange(count - 1)}>
        <Icon d="M5 12h14" />
      </button>
      <output aria-live="polite">{count}</output>
      <button type="button" aria-label="Agregar uno" disabled={count >= 20} onClick={() => onChange(count + 1)}>
        <Icon d="M12 5v14M5 12h14" />
      </button>
    </div>
  )
}

/** Diálogo nativo: el navegador se ocupa del foco, de Escape y de bloquear lo que queda detrás. */
export function Sheet({ open, onClose, className, label, children }: { open: boolean; onClose: () => void; className: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
    document.documentElement.classList.toggle('locked', !!document.querySelector('dialog[open]'))
  }, [open])
  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {children}
    </dialog>
  )
}
