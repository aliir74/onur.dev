import { COUNT, EVEN, GREW, sign, signed } from './marks'

export const BLUE = '#1D4FD0'
export const ORANGE = '#FF5A1F'
export const ORANGE_INK = '#B5350A'
export const INK = '#10163A'

const GRAVITY = 2300
const DIMMED = 0.13
const LEVELS = 8 // opacity steps, so all marks can be drawn in a few batches

export const clamp = (value, low, high) => Math.min(Math.max(value, low), high)
/** The share of a gap to close in this many seconds, whatever the frame rate. */
export const ease = (rate, seconds) => 1 - Math.exp(-rate * seconds)

/** All marks on one canvas. A spring pulls each mark to its place, or gravity drops it there. */
export class Field {
  constructor(canvas) {
    const floats = (value = 0) => new Float32Array(COUNT).fill(value)

    this.canvas = canvas
    this.context = canvas.getContext('2d')
    this.width = 0
    this.height = 0
    this.ratio = 1

    this.x = floats()
    this.y = floats()
    this.vx = floats()
    this.vy = floats()
    this.size = floats()
    this.alpha = floats()
    this.shown = floats(1) // 1, or DIMMED while another kind of mark is highlighted

    this.toX = floats()
    this.toY = floats()
    this.toSize = floats()
    this.toAlpha = floats()
    this.wait = floats()
    this.stiffness = floats(90)
    this.falling = new Uint8Array(COUNT)

    this.batches = Array.from({ length: 2 * (LEVELS + 1) }, () => new Int16Array(COUNT))
    this.batchSize = new Int16Array(this.batches.length)
  }

  resize(width, height) {
    this.width = width
    this.height = height
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(width * this.ratio)
    this.canvas.height = Math.round(height * this.ratio)
  }

  scatter(random) {
    for (let k = 0; k < COUNT; k++) {
      this.x[k] = random() * this.width
      this.y[k] = random() * this.height
    }
  }

  place(k, x, y, size, { alpha = 1, wait = 0, stiffness = 90 } = {}) {
    this.toX[k] = x
    this.toY[k] = y
    this.toSize[k] = size
    this.toAlpha[k] = alpha
    this.wait[k] = wait
    this.stiffness[k] = stiffness
    this.falling[k] = 0
  }

  drop(k, x, y, size, { alpha = 1, wait = 0, toss = 0 } = {}) {
    this.place(k, x, y, size, { alpha, wait })
    this.falling[k] = 1
    this.vy[k] = -toss
  }

  /** Moves everything on by a few milliseconds. Returns true while something still moves. */
  step(seconds, isShown) {
    const grow = ease(8, seconds)
    const fade = ease(14, seconds)
    let moving = false

    for (let k = 0; k < COUNT; k++) {
      this.size[k] += (this.toSize[k] - this.size[k]) * grow
      this.alpha[k] += (this.toAlpha[k] - this.alpha[k]) * grow

      const shown = isShown(k) ? 1 : DIMMED
      this.shown[k] += (shown - this.shown[k]) * fade
      if (Math.abs(shown - this.shown[k]) > 0.01) moving = true

      if (this.wait[k] > 0) {
        this.wait[k] -= seconds
        moving = true
      } else if (this.falling[k]) {
        this.fall(k, seconds)
        moving = true
      } else if (this.pull(k, seconds)) {
        moving = true
      }
    }
    return moving
  }

  fall(k, seconds) {
    this.vy[k] += GRAVITY * seconds
    this.y[k] += this.vy[k] * seconds
    this.x[k] += (this.toX[k] - this.x[k]) * ease(7, seconds)
    if (this.y[k] < this.toY[k]) return

    this.y[k] = this.toY[k]
    if (this.vy[k] > 260) {
      this.vy[k] *= -0.2 // a small bounce
    } else {
      this.vx[k] = this.vy[k] = this.falling[k] = 0
    }
  }

  pull(k, seconds) {
    const dx = this.toX[k] - this.x[k]
    const dy = this.toY[k] - this.y[k]
    const stiffness = this.stiffness[k]
    const damping = 1.75 * Math.sqrt(stiffness)
    this.vx[k] += (dx * stiffness - this.vx[k] * damping) * seconds
    this.vy[k] += (dy * stiffness - this.vy[k] * damping) * seconds
    this.x[k] += this.vx[k] * seconds
    this.y[k] += this.vy[k] * seconds
    if (Math.abs(dx) + Math.abs(dy) > 0.06 || Math.abs(this.vx[k]) + Math.abs(this.vy[k]) > 0.8) return true

    this.x[k] = this.toX[k]
    this.y[k] = this.toY[k]
    this.vx[k] = this.vy[k] = 0
    return false
  }

  /** Puts every mark in its final place at once: after a resize, or when motion is reduced. */
  settle(isShown) {
    this.x.set(this.toX)
    this.y.set(this.toY)
    this.size.set(this.toSize)
    this.alpha.set(this.toAlpha)
    for (const list of [this.vx, this.vy, this.wait, this.falling]) list.fill(0)
    for (let k = 0; k < COUNT; k++) this.shown[k] = isShown(k) ? 1 : DIMMED
  }

  /** Pushes the marks around a point away from it. */
  splash(x, y, radius, except) {
    for (let k = 0; k < COUNT; k++) {
      const dx = this.x[k] - x
      const dy = this.y[k] - y
      const distance = Math.hypot(dx, dy)
      if (distance >= radius || k === except) continue
      const speed = (520 * (1 - distance / radius)) / (distance || 1)
      this.vx[k] += dx * speed
      this.vy[k] += dy * speed
    }
  }

  nearest(x, y, reach, isShown) {
    let found = -1
    let best = reach * reach
    for (let k = 0; k < COUNT; k++) {
      if (this.alpha[k] < 0.1 || !isShown(k)) continue
      const distance = (this.x[k] - x) ** 2 + (this.y[k] - y) ** 2
      if (distance < best) {
        best = distance
        found = k
      }
    }
    return found
  }

  draw(lens) {
    const { context, batches, batchSize } = this
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    context.clearRect(0, 0, this.width, this.height)

    batchSize.fill(0)
    for (let k = 0; k < COUNT; k++) {
      const alpha = this.alpha[k] * this.shown[k]
      if (alpha < 0.03) continue
      const batch = signed[k] * (LEVELS + 1) + clamp(Math.round(alpha * LEVELS), 1, LEVELS)
      batches[batch][batchSize[batch]++] = k
    }

    for (let b = 0; b < batches.length; b++) {
      const level = b % (LEVELS + 1)
      context.globalAlpha = level / LEVELS
      context.fillStyle = b > LEVELS ? ORANGE : BLUE
      for (let i = 0; i < batchSize[b]; i++) this.drawMark(batches[b][i], lens, level === LEVELS)
    }
    context.globalAlpha = 1
  }

  drawMark(k, lens, opaque) {
    const { context } = this
    let x = this.x[k]
    let y = this.y[k]
    let half = this.size[k]

    if (lens.strength > 0.02) {
      const dx = x - lens.x
      const dy = y - lens.y
      const distance = Math.hypot(dx, dy)
      if (distance < lens.radius) {
        const near = 1 - distance / lens.radius
        const push = (lens.push * lens.strength * near * Math.min(1, distance / 12)) / (distance || 1)
        half *= 1 + lens.grow * near * near * lens.strength
        x += dx * push
        y += dy * push
      }
    }

    if (sign[k] === EVEN) {
      const radius = Math.max(0.9, half * 0.5)
      if (radius < 1.4) {
        context.fillRect(x - radius * 0.9, y - radius * 0.9, radius * 1.8, radius * 1.8)
      } else {
        context.beginPath()
        context.arc(x, y, radius, 0, 2 * Math.PI)
        context.fill()
      }
      return
    }

    const thin = Math.max(0.5, half * 0.31)
    context.fillRect(x - half, y - thin, 2 * half, 2 * thin)
    if (sign[k] !== GREW) return
    if (opaque) {
      context.fillRect(x - thin, y - half, 2 * thin, 2 * half)
    } else {
      // see-through marks: never paint the crossing twice
      context.fillRect(x - thin, y - half, 2 * thin, half - thin)
      context.fillRect(x - thin, y + thin, 2 * thin, half - thin)
    }
  }

  drawRing(k) {
    const { context } = this
    context.strokeStyle = INK
    context.lineWidth = 1.4
    context.beginPath()
    context.arc(this.x[k], this.y[k], Math.max(7, this.size[k] * 2.1 + 3), 0, 2 * Math.PI)
    context.stroke()
  }
}
