export const COLORS = { arena: '#E8DCC8', arenaClara: '#F7F1E7', oliva: '#5E6B4E', tinta: '#191E16', sandia: '#F2577C' }

export type Roast = 'Claro' | 'Medio' | 'Medio oscuro'
export type Method = 'Espresso' | 'Moka' | 'V60' | 'Prensa'
export type Flag = 'diagonales' | 'semicirculos' | 'damero' | 'arcos' | 'escalones' | 'ondas'

export type Coffee = {
  slug: string
  name: string
  country: string
  region: string
  notes: string[]
  roast: Roast
  methods: Method[]
  price: number
  altitude: string
  process: string
  flag: Flag
  story: string
}

export const coffees: Coffee[] = [
  {
    slug: 'palermo', name: 'Palermo', country: 'Colombia', region: 'Huila', notes: ['Panela', 'Naranja'], roast: 'Medio', methods: ['V60', 'Espresso'], price: 690,
    altitude: '1.750 m', process: 'Lavado', flag: 'semicirculos',
    story: 'Dulce y redondo, con una acidez que aparece al final. El que servimos cuando alguien pide “uno rico” y nada más.',
  },
  {
    slug: 'cordon', name: 'Cordón', country: 'Brasil', region: 'Cerrado', notes: ['Cacao', 'Nuez'], roast: 'Medio', methods: ['Espresso', 'Moka'], price: 590,
    altitude: '1.100 m', process: 'Natural', flag: 'diagonales',
    story: 'Cuerpo espeso y poca acidez. Aguanta la leche sin perderse, así que es el de los cortados de la mañana.',
  },
  {
    slug: 'prado', name: 'Prado', country: 'Etiopía', region: 'Sidamo', notes: ['Jazmín', 'Durazno'], roast: 'Claro', methods: ['V60'], price: 890,
    altitude: '2.000 m', process: 'Lavado', flag: 'arcos',
    story: 'Liviano y perfumado, casi un té. Pide filtro, agua a 93 grados y un rato sin apuro.',
  },
  {
    slug: 'sur', name: 'Sur', country: 'Guatemala', region: 'Antigua', notes: ['Chocolate', 'Ciruela'], roast: 'Medio oscuro', methods: ['Espresso', 'Prensa', 'Moka'], price: 720,
    altitude: '1.600 m', process: 'Lavado', flag: 'damero',
    story: 'El más intenso de la casa. Fruta madura y chocolate amargo, para después de comer.',
  },
  {
    slug: 'goes', name: 'Goes', country: 'Perú', region: 'Cajamarca', notes: ['Almendra', 'Miel'], roast: 'Medio', methods: ['Prensa', 'V60', 'Moka'], price: 650,
    altitude: '1.700 m', process: 'Lavado', flag: 'escalones',
    story: 'Suave y parejo de principio a fin. Sale bien en cualquier cafetera, incluso sin balanza.',
  },
  {
    slug: 'rambla', name: 'Rambla', country: 'Kenia', region: 'Nyeri', notes: ['Grosella', 'Pomelo'], roast: 'Claro', methods: ['V60', 'Prensa'], price: 950,
    altitude: '1.900 m', process: 'Lavado', flag: 'ondas',
    story: 'Jugoso, con una acidez que despierta. En verano lo hacemos frío, con mucho hielo.',
  },
]

export const getCoffee = (slug: string | null) => coffees.find((coffee) => coffee.slug === slug)

export const SIZES = [
  { id: '250', label: '250 g', factor: 1 },
  { id: '500', label: '500 g', factor: 1.9 },
  { id: '1000', label: '1 kg', factor: 3.6 },
] as const
export type SizeId = (typeof SIZES)[number]['id']
export const GRINDS = ['En grano', 'Espresso', 'Moka', 'V60', 'Prensa'] as const
export type Grind = (typeof GRINDS)[number]

export const priceFor = (coffee: Coffee, size: SizeId) => Math.round((coffee.price * SIZES.find((s) => s.id === size)!.factor) / 10) * 10
export const money = (value: number) => `$ ${value.toLocaleString('es-UY')}`
