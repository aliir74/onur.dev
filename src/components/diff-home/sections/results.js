import { RESULTS } from '../content'
import { clamp } from '../field'
import { ALL } from '../marks'

const FIRST_DROP = 1.55
const NEXT_DROP = 0.42

const smooth = (value) => {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

/** Four bars of time. The part that is gone falls off each bar into one heap. */
export function createResults({ field, part, parts, box, random, shuffle, still, signal, wake }) {
  const rows = parts('result')
  const bars = RESULTS.map(() => [])
  shuffle(ALL).forEach((k, i) => bars[i % bars.length].push(k))
  const gone = bars.map((bar, r) => bar.slice(Math.round(bar.length * RESULTS[r].left)))

  const home = new Map() // mark -> its place in the bar
  const heap = new Map() // mark -> its place in the heap
  let barSize = 2
  let heapSize = 2
  let clock = 0
  let drops = [] // [when, row]

  function layoutBars() {
    const tracks = rows.map((row) => box(row.querySelector('[data-part="track"]')))
    const { width, height } = tracks[0]
    const longest = Math.max(...bars.map((bar) => bar.length))
    let lines = 4
    while (lines < 20 && ((lines + 1) * width) / Math.ceil(longest / (lines + 1)) <= height - 5) lines++
    const pitch = width / Math.ceil(longest / lines)
    barSize = pitch * 0.37

    bars.forEach((bar, r) =>
      bar.forEach((k, i) => {
        const x = tracks[r].x + (Math.floor(i / lines) + 0.5) * pitch
        const y = tracks[r].bottom - 4 - ((i % lines) + 0.5) * pitch
        home.set(k, [x, y])
        field.place(k, x, y, barSize, { wait: 0.05 + r * 0.1 + (i / bar.length) * 0.35 })
      })
    )
    return pitch
  }

  // A low dune with a fixed profile and an exact count. Marks keep their left-to-right order, so nothing crosses.
  function layoutHeap(barPitch) {
    const area = box(part('heap'))
    const fallen = gone.flat().sort((a, b) => home.get(a)[0] - home.get(b)[0])
    const pitch = Math.min(barPitch, Math.sqrt((area.width * area.height * 0.56) / fallen.length))
    const columns = Math.floor(area.width / pitch)
    const small = field.width < 640
    const profile = Array.from({ length: columns }, (_, c) => {
      const at = c / (columns - 1)
      const rise = small ? 0.3 + 0.7 * smooth(at / 0.4) : 0.06 + 0.94 * smooth(at / 0.52)
      return rise * (1 - 0.6 * smooth((at - 0.8) / 0.2)) * (0.86 + 0.14 * Math.sin(at * 13 + 1))
    })
    const total = profile.reduce((sum, value) => sum + value, 0)

    let next = 0
    let owed = 0
    profile.forEach((value, c) => {
      owed += (value / total) * fallen.length
      for (let level = 0; owed >= 0.5 && next < fallen.length; level++, owed--) {
        heap.set(fallen[next++], [area.x + (c + 0.5) * pitch, area.bottom - (level + 0.5) * pitch])
      }
    })
    while (next < fallen.length) heap.set(fallen[next++], [area.x + area.width / 2, area.bottom])
    heapSize = pitch * 0.37
  }

  function drop(r, now = false) {
    rows[r].setAttribute('data-done', '')
    gone[r].forEach((k, i) => {
      const [x, y] = heap.get(k)
      const wait = now ? 0 : (1 - i / gone[r].length) * 0.3 + random() * 0.22
      field.drop(k, x, y, heapSize, { alpha: 0.62, wait, toss: 40 * random() })
    })
  }

  function replay(r) {
    if (still) return
    rows[r].removeAttribute('data-done')
    for (const k of gone[r]) field.place(k, ...home.get(k), barSize, { wait: random() * 0.2, stiffness: 120 })
    drops = [...drops.filter(([, row]) => row !== r), [clock + 1.15, r]].sort((a, b) => a[0] - b[0])
    wake()
  }

  rows.forEach((row, r) => row.querySelector('button').addEventListener('click', () => replay(r), { signal }))

  return {
    lens: { radius: 46, grow: 0.9, push: 4 },
    pointable: false, // here the marks only stand for time

    layout() {
      layoutHeap(layoutBars())
      rows.forEach((row) => row.removeAttribute('data-done'))
      clock = 0
      drops = rows.map((_, r) => [FIRST_DROP + r * NEXT_DROP, r])
    },

    tick(seconds) {
      clock += seconds
      while (drops.length && drops[0][0] <= clock) drop(drops.shift()[1])
      return drops.length > 0
    },

    finish() {
      drops.forEach(([, r]) => drop(r, true))
      drops = []
    }
  }
}
