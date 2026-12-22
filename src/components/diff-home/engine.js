import { STEPS } from './content'
import { clamp, ease, Field } from './field'
import { details, EVEN, GREW, isPublic, monthName, SHRANK, sign, signed } from './marks'
import { createAgents } from './sections/agents'
import { createContact } from './sections/contact'
import { createHello } from './sections/hello'
import { createOneApp } from './sections/one-app'
import { createOpenSource } from './sections/open-source'
import { createResults } from './sections/results'

const SECTIONS = [createHello, createResults, createAgents, createOneApp, createOpenSource, createContact]
const TEXT = 'a, button, input, label, [data-part="tip"], [data-part="log"]'
const WHAT_IT_DID = { [GREW]: 'grew the code', [SHRANK]: 'shrank the code', [EVEN]: 'left the size the same' }
const FILTERS = {
  grew: (k) => sign[k] === GREW,
  shrank: (k) => sign[k] === SHRANK,
  even: (k) => sign[k] === EVEN,
  signed: (k) => signed[k] === 1,
  unsigned: (k) => signed[k] === 0
}

/** The same "random" layout on every visit. */
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The layouts measure text, so they need the real font. A slow font must not keep the page still, though. */
async function fontReady(element) {
  const { fontFamily } = getComputedStyle(element)
  const cuts = ['260 40px', '820 40px'].map((cut) => document.fonts.load(`${cut} ${fontFamily}`))
  await Promise.race([Promise.allSettled(cuts), new Promise((resolve) => setTimeout(resolve, 2500))])
}

/**
 * Brings the server-rendered page to life: one canvas behind six sections, and every section gives each mark a new
 * place. CSS decides where the text and the drawing areas go; the sections measure those areas and fill them.
 * Returns a function that stops everything.
 */
export function startDiff(root) {
  const abort = new AbortController()
  const { signal } = abort
  const part = (name) => root.querySelector(`[data-part="${name}"]`)
  const parts = (name) => [...root.querySelectorAll(`[data-part="${name}"]`)]
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const home = window.location.pathname
  const routerState = window.history.state

  const stage = part('stage')
  const tabs = parts('tab')
  const panels = parts('panel')
  const filters = parts('filter')
  const tip = part('tip')
  const tipTitle = part('tip-title')
  const tipText = part('tip-text')
  const tipLink = part('tip-link')

  const field = new Field(part('canvas'))
  const random = seededRandom(11)
  const lens = { x: -999, y: -999, strength: 0, radius: 0, grow: 0, push: 0 }

  let sections = []
  let step = -1
  let filter = null
  let request = 0
  let last = 0
  let addressTime = 0 // when the address last changed
  let addressTimer = 0
  let touch = false
  let inside = false // the pointer is on the marks, not on text
  let near = -1 // the mark under the pointer
  let pinned = -1 // the mark that was clicked
  let tipSize = null

  const section = () => sections[step]
  const passesFilter = (k) => !filter || filter(k)
  const isShown = (k) => passesFilter(k) && (section().isShown?.(k) ?? true)

  /** Where an element is inside the stage. */
  function box(element) {
    const outer = stage.getBoundingClientRect()
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect()
    return {
      x: left - outer.left,
      y: top - outer.top,
      right: right - outer.left,
      bottom: bottom - outer.top,
      width,
      height
    }
  }

  function shuffle(list) {
    const shuffled = [...list]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    return shuffled
  }

  // ---- motion

  function advance(seconds) {
    const strength = inside ? 1 : 0
    lens.strength += (strength - lens.strength) * ease(12, seconds)
    const sectionMoves = section().tick?.(seconds) ?? false
    const marksMove = field.step(seconds, isShown)
    return sectionMoves || marksMove || Math.abs(strength - lens.strength) > 0.01
  }

  function draw() {
    section().beforeDraw?.()
    if (tipSize) placeTip()
    field.draw(lens)
    section().draw?.(field.context)
    if (pinned >= 0) field.drawRing(pinned)
    else if (near >= 0 && inside) field.drawRing(near)
  }

  function frame(now) {
    const elapsed = clamp((now - last) / 1000, 0, 0.05)
    const slices = Math.max(1, Math.ceil(elapsed * 120))
    last = now
    let moving = false
    if (still) settle()
    else for (let i = 0; i < slices; i++) moving = advance(elapsed / slices)
    draw()
    request = moving ? requestAnimationFrame(frame) : 0
  }

  /** Starts the loop. It stops by itself once nothing moves. */
  function wake() {
    if (request || step < 0 || signal.aborted) return
    last = performance.now()
    request = requestAnimationFrame(frame)
  }

  /** Skips the motion: everything goes to its final place at once. */
  function settle() {
    lens.strength = inside ? 1 : 0
    section().finish?.()
    field.settle(isShown)
  }

  // ---- pointing at a mark

  function describe(k) {
    const own = section().describe?.(k)
    if (own) return own
    const pull = details.get(k)
    if (pull) {
      return {
        title: pull.title ?? `Pull request #${pull.number}`,
        text: `${pull.repo.replace('aliir74/', '')}, ${pull.day} ${monthName(k)}`,
        url: pull.url
      }
    }
    return {
      title: `${isPublic[k] ? 'Public' : 'Private'}, ${monthName(k)}`,
      text: `It ${WHAT_IT_DID[sign[k]]}${signed[k] ? ', signed by an agent' : ''}.`
    }
  }

  function placeTip() {
    const k = pinned >= 0 ? pinned : near
    const [width, height] = tipSize
    const above = field.y[k] - height - 14
    const [x, y] = section().placeTip?.(k, width, height) ?? [
      clamp(field.x[k] + 14, 8, field.width - width - 8),
      above < 4 ? field.y[k] + 16 : above
    ]
    tip.style.transform = `translate(${x}px, ${y}px)`
  }

  function updateTip() {
    const k = pinned >= 0 ? pinned : near
    tip.toggleAttribute('data-on', k >= 0)
    tip.toggleAttribute('data-pinned', pinned >= 0)
    tipSize = null
    if (k < 0) return

    const { title, text, url } = describe(k)
    tipTitle.textContent = title
    tipText.textContent = text
    tipLink.hidden = !url || pinned < 0
    if (url) tipLink.href = url
    tipSize = [tip.offsetWidth, tip.offsetHeight]
    placeTip()
  }

  function point(event) {
    const bounds = stage.getBoundingClientRect()
    lens.x = event.clientX - bounds.left
    lens.y = event.clientY - bounds.top
    inside = !event.target.closest(TEXT)

    const canPoint = inside && section().pointable !== false
    const reach = touch ? 34 : section().reach ?? 22
    const found = canPoint ? field.nearest(lens.x, lens.y, reach, passesFilter) : -1
    if (found !== near) {
      near = found
      section().hover?.(found)
      if (pinned < 0) updateTip()
    }
    wake()
  }

  function unpoint() {
    inside = false
    near = -1
    section().hover?.(-1)
    if (pinned < 0) updateTip()
    wake()
  }

  function unpin() {
    if (pinned < 0) return
    pinned = -1
    updateTip()
    wake()
  }

  // ---- moving between sections

  function go(next) {
    if (next === step) return
    step = next
    inside = false
    near = pinned = -1
    updateTip()
    Object.assign(lens, section().lens)

    tabs.forEach((tab, i) => {
      if (i === step) tab.setAttribute('aria-current', 'step')
      else tab.removeAttribute('aria-current')
    })
    panels.forEach((panel, i) => {
      panel.toggleAttribute('data-on', i === step)
      panel.inert = i !== step
    })
    const nav = tabs[0].parentNode
    nav.scrollTo({ left: tabs[step].offsetLeft - nav.offsetLeft - 60, behavior: still ? 'auto' : 'smooth' })

    section().layout(true)
    wake()
  }

  const stepInAddress = () =>
    Math.max(
      0,
      STEPS.findIndex(({ id }) => `#${id}` === window.location.hash)
    )

  function visit(index) {
    const next = clamp(index, 0, sections.length - 1)
    if (next === step || step < 0) return
    const keepFocus = root.contains(document.activeElement)
    go(next)
    showAddress()
    if (keepFocus) tabs[next].focus({ preventScroll: true })
  }

  /**
   * Puts the current section in the address. Safari allows a page 100 changes in ten seconds, and the links to other
   * pages need some of them, so quick steps share one change.
   */
  function showAddress() {
    clearTimeout(addressTimer)
    if (window.location.pathname !== home) return // on the way to another page
    const wait = addressTime + 200 - performance.now()
    if (wait > 0) {
      addressTimer = setTimeout(showAddress, wait)
      return
    }
    addressTime = performance.now()
    const address = step ? `#${STEPS[step].id}` : home + window.location.search
    // Next needs its state to come back to this page, and an address that was typed, or clicked too early, has none
    const state = window.history.state ?? routerState
    // the browser's own function: Next's version adds a second call and renders the whole app again
    History.prototype.replaceState.call(window.history, state, '', address)
  }

  // ---- events

  const on = (target, type, listener) => target.addEventListener(type, listener, { signal })

  function listen() {
    on(root, 'pointerdown', (event) => (touch = event.pointerType === 'touch'))
    on(stage, 'pointermove', (event) => {
      if (event.pointerType === 'touch') return
      touch = false
      point(event)
    })
    on(stage, 'pointerleave', unpoint)
    on(stage, 'click', (event) => {
      if (event.target.closest(TEXT)) return
      point(event)
      pinned = near
      updateTip()
      if (touch) inside = false
      if (!still && section().pointable !== false) field.splash(lens.x, lens.y, 120, pinned)
      wake()
    })
    on(root, 'click', (event) => {
      const link = event.target.closest('a[data-step]')
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      visit(Number(link.dataset.step))
    })
    on(window, 'hashchange', () => {
      if (window.location.pathname !== home) return
      go(stepInAddress())
      showAddress()
    })
    on(window, 'keydown', (event) => {
      if (event.key === 'Escape') unpin()
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (event.target instanceof Element && event.target.closest('input')) return
      const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (!move) return
      event.preventDefault()
      visit(step + move)
    })
    filters.forEach((button) =>
      on(button, 'click', () => {
        const pressed = button.getAttribute('aria-pressed') !== 'true'
        filters.forEach((other) => other.setAttribute('aria-pressed', String(pressed && other === button)))
        filter = pressed ? FILTERS[button.dataset.filter] : null
        wake()
      })
    )
  }

  const resized = new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect()
    if (Math.abs(width - field.width) < 1 && Math.abs(height - field.height) < 1) return
    field.resize(width, height)
    section().layout(false)
    settle()
    draw()
  })

  fontReady(root).then(() => {
    if (signal.aborted) return
    const { width, height } = stage.getBoundingClientRect()
    field.resize(width, height)
    field.scatter(random)
    const context = { field, part, parts, box, random, shuffle, still, isTouch: () => touch, signal, wake }
    sections = SECTIONS.map((create) => create(context))
    listen()
    go(stepInAddress())
    showAddress()
    resized.observe(stage)
  })

  return () => {
    abort.abort()
    resized.disconnect()
    cancelAnimationFrame(request)
    clearTimeout(addressTimer)
  }
}
