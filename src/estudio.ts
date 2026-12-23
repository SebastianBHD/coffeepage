// Estudio de fotos de las bolsas (solo desarrollo). Genera las imágenes de public/bolsas.
import '@fontsource-variable/archivo/standard.css'
import { createStage } from './bag'
import { coffees } from './coffees'

const canvas = document.querySelector('canvas')!
const stage = await createStage(canvas, coffees[0])
Object.assign(window, {
  slugs: coffees.map((coffee) => coffee.slug),
  shot(slug: string, width: number, height: number, turn: number, tilt = 0, lean = 0) {
    stage.bag.setCoffee(coffees.find((coffee) => coffee.slug === slug)!)
    stage.resize(width, height, 1)
    stage.bag.object.rotation.set(tilt, turn, lean)
    stage.render()
    return canvas.toDataURL('image/png')
  },
})
document.title = 'listo'
