import { ISLANDS } from '../content'
import { clamp } from '../field'
import { ALL, isPublic } from '../marks'

const GOLDEN_ANGLE = 2.399963
const CELL = 2 // px per cell of the mask below

const islandOf = new Map(ISLANDS.flatMap((island, i) => island.marks.map((k) => [k, i])))
const sea = ALL.filter((k) => !islandOf.has(k))

/** Every public project is an island. The other marks are the sea around them. */
export function createOpenSource({ field, parts, box, random, shuffle, signal, wake }) {
  const names = parts('island-name')
  const texts = [
    ...names,
    ...names[0].closest('[data-part="panel"]').querySelectorAll('h2 > span, [data-part="sea-text"]')
  ]
  let named = -1 // the island whose name is under the pointer
  let pointed = -1 // the island whose mark is under the pointer

  names.forEach((name, i) => {
    const set = (value) => () => {
      named = value
      wake()
    }
    name.addEventListener('pointerenter', set(i), { signal })
    name.addEventListener('focus', set(i), { signal })
    name.addEventListener('pointerleave', set(-1), { signal })
    name.addEventListener('blur', set(-1), { signal })
  })

  function layoutIslands() {
    const pools = parts('pool').map(box)
    const widest = field.width < 640 ? 5.4 : 13
    const gap = Math.min(
      widest,
      ...ISLANDS.map((island, i) => {
        const room = Math.min(pools[i].width, pools[i].height) / 2 - 4
        return room / Math.sqrt(island.marks.length)
      })
    )

    return ISLANDS.map((island, i) => {
      const radius = gap * Math.sqrt(island.marks.length) + 2
      const x = pools[i].x + pools[i].width / 2
      const y = pools[i].bottom - radius - 3
      island.marks.forEach((k, j) => {
        const distance = gap * Math.sqrt(j + 0.5)
        field.place(
          k,
          x + Math.cos(j * GOLDEN_ANGLE) * distance,
          y + Math.sin(j * GOLDEN_ANGLE) * distance,
          Math.min(gap * 0.43, 4.6),
          { wait: 0.15 + i * 0.035 + random() * 0.1, stiffness: 80 }
        )
      })
      return { x, y, radius: radius + gap * 1.3 }
    })
  }

  /** Evenly spread places for the sea, outside the islands and the text. */
  function freePlaces(islands) {
    const { width, height } = field
    const columns = Math.ceil(width / CELL)
    const lines = Math.ceil(height / CELL)
    const taken = new Uint8Array(columns * lines)
    const take = (x0, y0, x1, y1) => {
      const from = clamp(Math.floor(x0 / CELL), 0, columns)
      const to = clamp(Math.ceil(x1 / CELL), 0, columns)
      const last = Math.min(lines, Math.ceil(y1 / CELL))
      for (let line = Math.max(0, Math.floor(y0 / CELL)); line < last; line++) {
        taken.fill(1, line * columns + from, line * columns + to)
      }
    }
    for (const text of texts) {
      const { x, y, right, bottom } = box(text)
      take(x - 8, y - 4, right + 8, bottom + 4)
    }
    for (const { x, y, radius } of islands) {
      for (let dy = -radius; dy < radius; dy += CELL) {
        const half = Math.sqrt(radius * radius - dy * dy)
        take(x - half, y + dy, x + half, y + dy + CELL)
      }
    }

    const lattice = (pitch) => {
      const places = []
      for (let y = pitch / 2, line = 0; y < height - 2; y += pitch * 0.866, line++) {
        for (let x = pitch * (line % 2 ? 0.75 : 0.25); x < width - 2; x += pitch) {
          if (!taken[Math.floor(y / CELL) * columns + Math.floor(x / CELL)]) places.push([x, y])
        }
      }
      return places
    }

    // the widest spacing that still has a place for every mark
    const room = taken.reduce((sum, value) => sum + 1 - value, 0) * CELL * CELL
    const guess = Math.sqrt(room / 0.866 / sea.length)
    let low = guess * 0.8
    let high = guess * 1.1
    for (let n = 0; n < 8; n++) {
      const middle = (low + high) / 2
      if (lattice(middle).length >= sea.length) low = middle
      else high = middle
    }
    return { pitch: low, places: shuffle(lattice(low)).slice(0, sea.length) }
  }

  /** Gives each place to a mark from the same part of the window, so the sea fills in without crossing itself. */
  function* pair(places) {
    const slices = 18
    const each = Math.ceil(sea.length / slices)
    const marks = [...sea].sort((a, b) => field.x[a] - field.x[b])
    places.sort((a, b) => a[0] - b[0])
    for (let i = 0; i < sea.length; i += each) {
      const some = marks.slice(i, i + each).sort((a, b) => field.y[a] - field.y[b])
      const spots = places.slice(i, i + each).sort((a, b) => a[1] - b[1])
      for (let j = 0; j < some.length; j++) yield [some[j], spots[j]]
    }
  }

  return {
    lens: { radius: 46, grow: 0.9, push: 4 },
    reach: 14,

    layout(entering) {
      if (entering) named = pointed = -1
      const { pitch, places } = freePlaces(layoutIslands())
      const size = clamp(pitch * 0.2, 1.3, 3.4)
      for (const [k, [x, y]] of pair(places)) {
        // a public pull request from a smaller repo stands out from the private ones
        const bright = isPublic[k]
        field.place(k, x, y, bright ? size * 1.5 : size, {
          alpha: bright ? 1 : 0.26,
          wait: random() * 0.35,
          stiffness: 60
        })
      }
    },

    isShown(k) {
      const island = named < 0 ? pointed : named
      return island < 0 || islandOf.get(k) === island
    },
    hover(k) {
      pointed = islandOf.get(k) ?? -1
    }
  }
}
