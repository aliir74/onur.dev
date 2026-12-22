import { EMAIL } from '../content'
import { ease, ORANGE, ORANGE_INK } from '../field'
import { COUNT } from '../marks'

const ACROSS = 51 // a plus with arms 17 marks wide has 1,445 places: enough for every mark and one more
const ARM = ACROSS / 3

/** One big plus, filled month by month. The next place is open, and it belongs to the visitor. */
export function createContact({ field, part, box, random, signal, wake }) {
  const title = part('title')
  const send = part('send')
  const yours = part('yours')
  const open = { x: 0, y: 0, half: 5, alpha: 0, filled: 0 }

  title.addEventListener(
    'input',
    () => {
      const subject = title.value.trim()
      send.href = `mailto:${EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`
      wake()
    },
    { signal }
  )
  title.addEventListener(
    'keydown',
    (event) => {
      // Enter can also confirm a word in an input method. Safari reports that one with key code 229 only
      if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) send.click()
    },
    { signal }
  )

  return {
    lens: { radius: 46, grow: 0.9, push: 4 },

    layout(entering) {
      const area = box(part('plus'))
      const pitch = Math.min(area.width, area.height) / ACROSS
      const spare = area.width - pitch * ACROSS
      const left = area.x + (field.width < 640 ? spare / 2 : spare)
      const top = area.y + (area.height - pitch * ACROSS) / 2
      if (entering) open.alpha = 0

      let k = 0
      for (let column = 0; column < ACROSS && k <= COUNT; column++) {
        const tall = column >= ARM && column < 2 * ARM
        const [from, to] = tall ? [0, ACROSS] : [ARM, 2 * ARM]
        for (let line = to - 1; line >= from && k <= COUNT; line--, k++) {
          const x = left + (column + 0.5) * pitch
          const y = top + (line + 0.5) * pitch
          if (k < COUNT) {
            field.place(k, x, y, pitch * 0.37, { wait: (k / COUNT) * 0.7 + random() * 0.08 })
          } else {
            Object.assign(open, { x, y, half: Math.max(5, pitch * 0.78) })
          }
        }
      }

      // the line from the word "yours" down to the open place
      const start = top + ARM * pitch - 14
      Object.assign(yours.style, {
        left: `${open.x}px`,
        top: `${start}px`,
        height: `${Math.max(8, open.y - open.half - start)}px`
      })
    },

    tick(seconds) {
      const filled = title.value ? 1 : 0
      open.alpha += (1 - open.alpha) * ease(6, seconds)
      open.filled += (filled - open.filled) * ease(10, seconds)
      return Math.abs(1 - open.alpha) + Math.abs(filled - open.filled) > 0.01
    },

    finish() {
      open.alpha = 1
      open.filled = title.value ? 1 : 0
    },

    draw(context) {
      const { x, y, half } = open
      const thin = half * 0.36
      context.beginPath()
      for (const [dx, dy] of [
        [-thin, -half],
        [thin, -half],
        [thin, -thin],
        [half, -thin],
        [half, thin],
        [thin, thin],
        [thin, half],
        [-thin, half],
        [-thin, thin],
        [-half, thin],
        [-half, -thin],
        [-thin, -thin]
      ]) {
        context.lineTo(x + dx, y + dy)
      }
      context.closePath()
      context.globalAlpha = open.alpha
      context.fillStyle = '#fff'
      context.fill()
      context.globalAlpha = open.alpha * open.filled
      context.fillStyle = ORANGE
      context.fill()
      context.globalAlpha = open.alpha
      context.strokeStyle = ORANGE_INK
      context.lineWidth = 1.5
      context.stroke()
      context.globalAlpha = 1
    }
  }
}
