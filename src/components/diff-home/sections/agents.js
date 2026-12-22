import { clamp } from '../field'
import { ALL, COUNT, quarterIn, quarterName, quarterOf, signed } from '../marks'

const FIRST = quarterIn(2022, 3) // the handful from before this share one short column
const LAST = quarterIn(2026, 4)
const LEAD = 1.7 // room for that short column, in columns

const merged = new Map()
const helped = new Map()
for (const k of ALL) {
  const quarter = Math.max(quarterOf(k), FIRST - 1)
  merged.set(quarter, (merged.get(quarter) ?? 0) + 1)
  helped.set(quarter, (helped.get(quarter) ?? 0) + signed[k])
}
const tallest = Math.max(...merged.values())
const firstSigned = signed.indexOf(1)

/** The same marks as columns, one per quarter. */
export function createAgents({ field, part, box, random }) {
  const chart = part('chart')
  const texts = [...chart.parentNode.querySelectorAll('h2 > span, p, a')]
  const middle = new Map() // quarter -> x of its column
  let hovered = null

  const columnOf = (k) => Math.max(quarterOf(k), FIRST - 1)

  function label(kind, style, text = '') {
    const element = document.createElement('div')
    element.dataset.kind = kind
    Object.assign(element.style, style)
    const words = document.createElement('span')
    text.split('\n').forEach((line, i) => words.append(...(i ? [document.createElement('br'), line] : [line])))
    element.append(words)
    chart.append(element)
    return element
  }

  /** How many marks go side by side: whatever gives the biggest marks, as long as no column reaches the text. */
  function fit(area, column, gap, textBoxes) {
    let best = null
    for (let across = 3; across <= 9; across++) {
      const pitch = Math.min(column / (across + gap), (area.height - 4) / Math.ceil(tallest / across))
      const clear = [...merged].every(([quarter, count]) => {
        const left = area.x + Math.max(0, LEAD + quarter - FIRST) * column
        const top = area.bottom - Math.ceil(count / across) * pitch - 6
        return textBoxes.every((text) => top > text.bottom || left > text.right || left + column < text.x)
      })
      if (!best || clear > best.clear || (clear === best.clear && pitch > best.pitch)) best = { across, pitch, clear }
    }
    return best
  }

  return {
    lens: { radius: 46, grow: 0.9, push: 4 },

    layout(entering) {
      if (entering) hovered = null
      const area = box(chart)
      const column = area.width / (LAST - FIRST + 1 + LEAD)
      const small = area.width < 520

      const textBoxes = texts.map(box)
      const { across, pitch } = fit(area, column, small ? 0.5 : 1, textBoxes)

      const stacked = new Map()
      for (const k of ALL) {
        const quarter = columnOf(k)
        const early = quarter < FIRST
        const wide = early ? 2 : across
        const i = stacked.get(quarter) ?? 0
        const left = early ? area.x : area.x + (LEAD + quarter - FIRST) * column + (column - across * pitch) / 2
        stacked.set(quarter, i + 1)
        middle.set(quarter, left + (wide * pitch) / 2)
        field.place(
          k,
          left + ((i % wide) + 0.5) * pitch,
          area.bottom - (Math.floor(i / wide) + 0.5) * pitch,
          pitch * 0.37,
          { wait: 0.05 + (k / COUNT) * 0.95 + random() * 0.06 }
        )
      }

      chart.replaceChildren()
      const px = (value) => `${value}px`
      const under = area.height + 3
      label('base', { left: 0, top: px(under), width: px(2.4 * pitch) })
      label('base', { left: px(LEAD * column), top: px(under), right: 0 })
      label('year', { left: 0, top: px(under + 4), transform: 'none' }, small ? '’17' : '2017')
      for (let year = 2022; year <= 2026; year++) {
        const at = LEAD + Math.max(0, quarterIn(year, 1) - FIRST) + 0.5
        label('year', { left: px(at * column), top: px(under + 4) }, small ? `’${year - 2000}` : `${year}`)
      }

      const height = (quarter) => Math.ceil(merged.get(quarter) / across) * pitch
      const edge = area.width - (middle.get(LAST) - area.x) + (across * pitch) / 2
      const peak = label(
        'peak',
        { right: px(edge + 9), top: px(area.height - height(LAST) - 2) },
        `${merged.get(LAST)} in the\nlast quarter`
      )
      // it can sit anywhere beside the column, so it goes lower when text is in the way
      const words = box(peak)
      const inTheWay = textBoxes.find(
        (text) => words.x < text.right + 8 && words.y < text.bottom + 4 && words.bottom > text.y - 4
      )
      if (inTheWay) peak.style.top = px(inTheWay.bottom + 8 - area.y)

      // the pole of this flag gets shorter when there is text above it
      const flagX = field.toX[firstSigned]
      const flagFoot = area.height - height(quarterOf(firstSigned)) - 4
      const above = textBoxes.filter((text) => text.x < flagX && text.right > flagX - 140)
      const room = area.y + flagFoot - Math.max(0, ...above.map((text) => text.bottom)) - 24
      const pole = clamp(room, 10, small ? 34 : 46)
      label(
        'flag',
        { left: px(flagX - area.x), top: px(flagFoot - pole), height: px(pole) },
        small ? 'first orange' : 'first orange mark'
      )
    },

    isShown: (k) => hovered === null || columnOf(k) === hovered,
    hover(k) {
      hovered = k < 0 ? null : columnOf(k)
    },

    describe(k) {
      const quarter = columnOf(k)
      return {
        title: quarter < FIRST ? '2017 to 2019' : quarterName(quarter),
        text: `${merged.get(quarter)} merged, ${helped.get(quarter)} signed by an agent`
      }
    },

    /** Above the column, or left of it when the column reaches the top. */
    placeTip(k, width, height) {
      const quarter = columnOf(k)
      let top = field.height
      for (const other of ALL) if (columnOf(other) === quarter) top = Math.min(top, field.y[other])
      const inside = (x) => clamp(x, 8, field.width - width - 8)
      if (top - height - 10 >= 4) return [inside(middle.get(quarter) - width / 2), top - height - 10]
      return [inside(middle.get(quarter) - width - 34), clamp(field.y[k] - height / 2, 8, field.height - height - 8)]
    }
  }
}
