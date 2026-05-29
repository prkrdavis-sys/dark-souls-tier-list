// Forge particle system — true 3D perspective, walking forward through falling embers

const canvas = document.getElementById('forge-canvas')
if (!canvas) throw new Error('forge-canvas not found')
const ctx = canvas.getContext('2d')

// Focal length — controls field of view depth
const FOCAL = 500

let W = 0, H = 0, VX = 0, VY = 0

function resize() {
  W  = canvas.width  = window.innerWidth
  H  = canvas.height = window.innerHeight
  VX = W * 0.5
  VY = H * 0.38   // eye-level horizon, slightly above center
}
resize()
window.addEventListener('resize', resize, { passive: true })

// ─────────────────────────────────────────────────────────────────────
//  3D helpers
//  Each particle lives in world-space (x3, y3, z3).
//  z3 large = far away. z3 small = close to viewer.
//  Walking forward means z3 decreases each frame.
//  Gravity means y3 decreases each frame.
//  Perspective project: scale = FOCAL / z3
//    screenX = VX + x3 * scale
//    screenY = VY - y3 * scale   (y3 up = screen up)
// ─────────────────────────────────────────────────────────────────────

function project(x3, y3, z3) {
  const s = FOCAL / z3
  return { sx: VX + x3 * s, sy: VY - y3 * s, scale: s }
}

// ─────────────────────────────────────────────────────────────────────
//  SPARK — hot metal chip flying through the scene.
//  Trail is computed by projecting the previous frame's position,
//  giving a true perspective-correct streak.
// ─────────────────────────────────────────────────────────────────────
class Spark {
  constructor(stagger = false) { this._init(stagger) }

  _init(stagger = false) {
    this.x3 = (Math.random() - 0.5) * W * 1.8
    this.y3 = (Math.random() - 0.35) * H * 1.6
    // spawn at mid-range so they're visible immediately, not tiny dots far away
    this.z3 = stagger ? 80 + Math.random() * 1500 : 300 + Math.random() * 500
    this.vz = -(2.2 + Math.random() * 4.4)
    this.vy = -(0.6 + Math.random() * 1.4)
    this.ay = -(0.022 + Math.random() * 0.032)
    this.vx = (Math.random() - 0.5) * 0.5
    this.hue   = 26 + Math.random() * 36
    this.thick = 0.55 + Math.random() * 0.9
    // short lifetime — spark flashes on screen then vanishes
    this.life    = stagger ? Math.floor(Math.random() * 28) : 0
    this.maxLife = 18 + Math.floor(Math.random() * 20)  // ~0.3–0.6 s at 60fps
  }

  update() {
    this.life++
    this.vy += this.ay
    this.z3 += this.vz
    this.y3 += this.vy
    this.x3 += this.vx
    if (this.life >= this.maxLife || this.z3 < 10) this._init()
  }

  draw() {
    if (this.z3 < 10) return
    const { sx, sy, scale } = project(this.x3, this.y3, this.z3)
    if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) return

    // fade in fast, hold, fade out fast — based on lifetime
    const lt   = this.life / this.maxLife           // 0 → 1 over lifespan
    const fade = lt < 0.12 ? lt / 0.12 : lt > 0.72 ? (1 - lt) / 0.28 : 1
    if (fade <= 0.01) return

    const t = 1 - Math.min(1, this.z3 / 1800)

    const pz = this.z3 - this.vz
    if (pz < 10) return
    const prev      = project(this.x3 - this.vx, this.y3 - this.vy, pz)
    const trailDist = Math.hypot(sx - prev.sx, sy - prev.sy)
    const trailLen  = trailDist * 5 + scale * 14
    const ang = Math.atan2(sy - prev.sy, sx - prev.sx)
    const tx  = sx - Math.cos(ang) * trailLen
    const ty  = sy - Math.sin(ang) * trailLen

    const size      = Math.max(0.3, (this.thick + t * 3.0) * scale * 0.13)
    const lightness = 72 + (1 - t) * 22

    ctx.save()
    ctx.globalAlpha = fade * 0.92

    const grad = ctx.createLinearGradient(tx, ty, sx, sy)
    grad.addColorStop(0, `hsla(${this.hue}, 100%, ${lightness}%, 0)`)
    grad.addColorStop(1, `hsl(${this.hue}, 100%, ${lightness}%)`)
    ctx.strokeStyle = grad
    ctx.lineWidth   = Math.max(0.4, size * 0.7)
    ctx.lineCap     = 'round'
    ctx.beginPath()
    ctx.moveTo(tx, ty)
    ctx.lineTo(sx, sy)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(sx, sy, Math.max(0.35, size * 0.55), 0, Math.PI * 2)
    ctx.fillStyle = `hsl(${this.hue + 22}, 100%, 96%)`
    ctx.fill()

    ctx.restore()
  }
}

// ─────────────────────────────────────────────────────────────────────
//  ASH — slow dark flake tumbling through the air.
//  Wobbles in world-space, grows as it nears the viewer.
// ─────────────────────────────────────────────────────────────────────
class Ash {
  constructor(stagger = false) { this._init(stagger) }

  _init(stagger = false) {
    this.x3 = (Math.random() - 0.5) * W * 1.8
    this.y3 = (Math.random() - 0.35) * H * 1.6
    this.z3 = stagger ? 80 + Math.random() * 1500 : 1200 + Math.random() * 600
    this.vz = -(0.8 + Math.random() * 1.6)
    this.vy = -(0.22 + Math.random() * 0.48)
    this.ay = -(0.004 + Math.random() * 0.008)
    this.vx = (Math.random() - 0.5) * 0.45
    this.wobble  = (Math.random() - 0.5) * 0.012
    this.baseSize = 0.9 + Math.random() * 1.5
    const b = 74 + Math.floor(Math.random() * 58)
    this.r = b; this.g = Math.max(0, b - 14); this.b2 = Math.max(0, b - 28)
  }

  update() {
    this.vy += this.ay
    this.vx += this.wobble
    this.z3 += this.vz
    this.y3 += this.vy
    this.x3 += this.vx
    if (this.z3 < 10) this._init()
  }

  draw() {
    if (this.z3 < 10) return
    const { sx, sy, scale } = project(this.x3, this.y3, this.z3)
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) return

    const t    = 1 - Math.min(1, this.z3 / 1800)
    const fade = t < 0.04 ? t / 0.04 : t > 0.76 ? (1 - t) / 0.24 : 1
    if (fade <= 0.01) return

    const size = Math.max(0.4, (this.baseSize + t * 2.6) * scale * 0.11)

    ctx.save()
    ctx.globalAlpha = fade * 0.62
    ctx.beginPath()
    ctx.ellipse(sx, sy, size, Math.max(0.2, size * 0.52), this.vx * 1.5, 0, Math.PI * 2)
    ctx.fillStyle = `rgb(${this.r}, ${this.g}, ${this.b2})`
    ctx.fill()
    ctx.restore()
  }
}

// ─────────────────────────────────────────────────────────────────────
//  EMBER — glowing orange dot with a soft bloom.
//  Slower than sparks, glow expands as it nears.
// ─────────────────────────────────────────────────────────────────────
class Ember {
  constructor(stagger = false) { this._init(stagger) }

  _init(stagger = false) {
    this.x3 = (Math.random() - 0.5) * W * 1.8
    this.y3 = (Math.random() - 0.35) * H * 1.6
    this.z3 = stagger ? 80 + Math.random() * 1500 : 1200 + Math.random() * 600
    this.vz = -(1.2 + Math.random() * 2.4)
    this.vy = -(0.32 + Math.random() * 0.72)
    this.ay = -(0.008 + Math.random() * 0.014)
    this.vx = (Math.random() - 0.5) * 0.35
    this.hue      = 16 + Math.floor(Math.random() * 36)
    this.baseSize = 1.2 + Math.random() * 1.0
  }

  update() {
    this.vy += this.ay
    this.z3 += this.vz
    this.y3 += this.vy
    this.x3 += this.vx
    if (this.z3 < 10) this._init()
  }

  draw() {
    if (this.z3 < 10) return
    const { sx, sy, scale } = project(this.x3, this.y3, this.z3)
    if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) return

    const t    = 1 - Math.min(1, this.z3 / 1800)
    const fade = t < 0.05 ? t / 0.05 : t > 0.72 ? (1 - t) / 0.28 : 1
    if (fade <= 0.01) return

    const r = Math.max(0.4, (this.baseSize + t * 3.0) * scale * 0.11)

    ctx.save()
    ctx.globalAlpha = fade * 0.74
    const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 3.0)
    grd.addColorStop(0,   `hsl(${this.hue + 22}, 100%, 94%)`)
    grd.addColorStop(0.4, `hsl(${this.hue}, 100%, 60%)`)
    grd.addColorStop(1,   `hsla(${this.hue}, 80%, 28%, 0)`)
    ctx.beginPath()
    ctx.arc(sx, sy, r * 3.0, 0, Math.PI * 2)
    ctx.fillStyle = grd
    ctx.fill()
    ctx.restore()
  }
}

// ─────────────────────────────────────────────────────────────────────
//  Flash — warm burst near eye-level when a grind moment fires
// ─────────────────────────────────────────────────────────────────────
let flashAlpha = 0

function drawFlash() {
  if (flashAlpha <= 0) return
  const r   = 55 + (1 - flashAlpha) * 90
  const grd = ctx.createRadialGradient(VX, VY, 0, VX, VY, r)
  grd.addColorStop(0,   `rgba(255, 220, 140, ${flashAlpha * 0.50})`)
  grd.addColorStop(0.5, `rgba(255, 160, 60,  ${flashAlpha * 0.20})`)
  grd.addColorStop(1,   `rgba(255, 120, 30, 0)`)
  ctx.save()
  ctx.beginPath()
  ctx.arc(VX, VY, r, 0, Math.PI * 2)
  ctx.fillStyle = grd
  ctx.fill()
  ctx.restore()
  flashAlpha = Math.max(0, flashAlpha - 0.026)
}

// ─────────────────────────────────────────────────────────────────────
//  Pool & loop
// ─────────────────────────────────────────────────────────────────────
const SPARK_COUNT = 18
const ASH_COUNT   = 22
const EMBER_COUNT = 10

const sparks = Array.from({ length: SPARK_COUNT }, () => new Spark(true))
const ashes  = Array.from({ length: ASH_COUNT },   () => new Ash(true))
const embers = Array.from({ length: EMBER_COUNT },  () => new Ember(true))

let burstClock = 0
const BURST_EVERY = 170

function loop() {
  ctx.clearRect(0, 0, W, H)

  burstClock++
  if (burstClock % BURST_EVERY === 0) {
    flashAlpha = 1
    sparks.slice(0, 14).forEach(s => { s._init(); s.vz *= 1.6; s.ay *= 1.4 })
    embers.slice(0, 8).forEach(e => e._init())
  }

  drawFlash()
  ashes.forEach(a  => { a.update(); a.draw() })
  embers.forEach(e => { e.update(); e.draw() })
  sparks.forEach(s => { s.update(); s.draw() })

  requestAnimationFrame(loop)
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  loop()
}
