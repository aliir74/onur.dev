import { APP_OPENS_ON, MILESTONES } from '../content'
import { clamp, ease } from '../field'
import { ALL, APP, COUNT } from '../marks'

const LAST = APP.length - 1
const LENS = 2.5 // how much taller the row under the lens is
const LENS_REACH = 1.7 // in rows
const base = APP.map((pull) => (MILESTONES.has(pull.number) ? 2.15 : 1))

/** ShotPrompt as a log, newest first. A lens opens up the rows around it, so 52 rows fit without scrolling. */
export function createOneApp({ field, part, box, random, still, isTouch, signal, wake }) {
  const log = part('log')
  const links = [...log.querySelectorAll('a')]
  const detail = {
    when: part('detail-when'),
    title: part('detail-title'),
    link: part('detail-link')
  }
  const inApp = new Set(APP.map((pull) => pull.k))
  const others = ALL.filter((k) => !inApp.has(k))
  const drawnWeight = new Array(APP.length).fill(0)

  let area = box(log)
  let lineHeight = 24
  let at = APP_OPENS_ON // where the lens is now, in rows
  let target = APP_OPENS_ON
  let drawn = -1
  let described = -1

  const weight = (i, lens) => base[i] + LENS * Math.exp(-(((i - lens) / LENS_REACH) ** 2))

  function drawRows() {
    // while the lens flies past, rows only move; their text changes once it slows down
    const calm = Math.abs(target - at) < 3
    const unit = area.height / APP.reduce((sum, _, i) => sum + weight(i, at), 0)
    let top = 0
    drawn = at

    APP.forEach((pull, i) => {
      const height = weight(i, at) * unit
      const middle = top + height / 2
      const scale = clamp(height / (lineHeight * 1.04), 0.28, 1)
      const near = Math.exp(-(((i - at) / 0.8) ** 2))
      top += height

      links[i].style.transform = `translate(14px, ${(middle - lineHeight / 2).toFixed(2)}px) scale(${scale.toFixed(3)})`
      // few steps: every new weight is a new font instance
      const milestone = MILESTONES.has(pull.number)
      const fontWeight = Math.min(780, Math.round(((milestone ? 620 : 400) + near * 330) / 80) * 80)
      if (calm && drawnWeight[i] !== fontWeight) {
        drawnWeight[i] = fontWeight
        links[i].style.fontWeight = fontWeight
        links[i].toggleAttribute('data-quiet', near <= 0.3 && !milestone)
      }

      field.toX[pull.k] = area.x + 5
      field.toY[pull.k] = area.y + middle
      field.toSize[pull.k] = clamp(height * 0.2, 1.4, 6)
    })

    const nearest = Math.round(at)
    if (calm && nearest !== described) describe(nearest)
  }

  function describe(i) {
    const pull = APP[i]
    described = i
    detail.when.textContent = `Day ${pull.projectDay}, ${pull.date}`
    detail.title.textContent = pull.title
    detail.link.textContent = `Pull request #${pull.number} on GitHub`
    detail.link.href = pull.url
    links.forEach((link, j) => (link.tabIndex = j === i ? 0 : -1))
  }

  function seek(i) {
    target = clamp(i, 0, LAST)
    wake()
  }

  /** The row that ends up under the pointer once the lens gets there. */
  function seekTo(clientY) {
    const y = clientY - log.getBoundingClientRect().top
    let low = -0.5
    let high = LAST + 0.5
    for (let n = 0; n < 18; n++) {
      const middle = (low + high) / 2
      let total = 0
      let above = 0
      for (let i = 0; i <= LAST; i++) {
        const height = weight(i, middle)
        total += height
        above += height * clamp(middle + 0.5 - i, 0, 1)
      }
      if ((above / total) * area.height < y) low = middle
      else high = middle
    }
    seek(Math.round(low))
  }

  log.addEventListener('pointermove', (event) => event.pointerType !== 'touch' && seekTo(event.clientY), { signal })
  log.addEventListener(
    'click',
    (event) => {
      // on a touch screen a tap reads the row; the link is in the text above the log. Enter still opens it (detail 0)
      if (!isTouch() || event.detail === 0) return
      event.preventDefault()
      seekTo(event.clientY)
    },
    { signal }
  )
  log.addEventListener(
    'keydown',
    (event) => {
      const move = { ArrowUp: -1, ArrowDown: 1 }[event.key]
      if (!move) return
      event.preventDefault()
      seek(Math.round(target) + move)
      links[target].focus({ preventScroll: true })
    },
    { signal }
  )
  links.forEach((link, i) => link.addEventListener('focus', () => seek(i), { signal }))
  // without this script every row is a link of its own; with it, Tab stops once and the arrow keys do the rest
  log.setAttribute('aria-label', 'ShotPrompt pull requests, newest first. Use the up and down arrow keys.')
  describe(APP_OPENS_ON)
  drawRows() // style the rows now, not in the middle of a transition

  return {
    lens: { radius: 46, grow: 0.9, push: 4 },

    layout(entering) {
      const strip = box(part('strip'))
      const across = Math.max(1, Math.round(strip.width / Math.sqrt((strip.width * strip.height) / others.length)))
      const pitch = strip.height / Math.ceil(others.length / across)
      others.forEach((k, i) =>
        field.place(
          k,
          strip.right - (across - (i % across) - 0.5) * pitch,
          strip.bottom - (Math.floor(i / across) + 0.5) * pitch,
          pitch * 0.36,
          { alpha: 0.5, wait: (i / COUNT) * 0.5 + random() * 0.1 }
        )
      )

      area = box(log)
      lineHeight = links[0].offsetHeight
      if (entering) {
        target = APP_OPENS_ON
        at = still ? target : LAST // it opens with a sweep up from the first pull request
      }
      APP.forEach((pull, i) => field.place(pull.k, 0, 0, 2, { wait: 0.35 + (1 - i / LAST) * 0.35, stiffness: 260 }))
      drawRows()
    },

    tick(seconds) {
      const gap = target - at
      const moving = Math.abs(gap) > 0.002
      at = moving ? at + gap * ease(Math.abs(gap) > 12 ? 3.2 : 11, seconds) : target
      return moving
    },

    beforeDraw() {
      if (at !== drawn) drawRows()
    },

    finish() {
      at = target
      drawRows()
    }
  }
}
