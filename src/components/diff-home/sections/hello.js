import { COUNT, FACE, FACE_SIZE } from '../marks'

const WIDTH = 340
const HEIGHT = 440

/** The portrait, drawn in merge order: the oldest pull requests are the collar, the newest are the hair. */
export function createHello({ field, part, box, random }) {
  return {
    lens: { radius: 74, grow: 1.5, push: 9 },

    layout() {
      const area = box(part('face'))
      const scale = Math.min(area.width / WIDTH, area.height / HEIGHT)
      const left = area.x + (area.width - WIDTH * scale) / 2
      const top = area.bottom - HEIGHT * scale

      for (let k = 0; k < COUNT; k++) {
        field.place(
          k,
          left + (FACE[2 * k] / 10) * scale,
          top + (FACE[2 * k + 1] / 10) * scale,
          1.56 * scale * Math.sqrt(FACE_SIZE[k] / 100),
          { wait: (k / COUNT) * 0.55 + random() * 0.12 }
        )
      }
    }
  }
}
