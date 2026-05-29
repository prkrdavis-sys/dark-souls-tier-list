// bonfire.js — Dark Souls bonfire with sword, drawn on its own canvas layer

const bc  = document.getElementById('bonfire-canvas')
if (!bc) throw new Error('bonfire-canvas not found')
const bx  = bc.getContext('2d')

let BW, BH, BX, BY, S

function bResize() {
  BW = bc.width  = window.innerWidth
  BH = bc.height = window.innerHeight
  BX = BW * 0.5
  BY = BH * 0.58   // base of the ash pile, lower-center
  S  = Math.min(1.3, Math.min(BW, BH) / 860)
}
bResize()
window.addEventListener('resize', bResize, { passive: true })

let tick = 0

// ── Flame helper ──────────────────────────────────────────────────────
// Draws a teardrop flame shape from (cx, baseY) using a bezier curve.
function drawFlame(cx, baseY, w, h, lean, grad, alpha) {
  bx.save()
  bx.globalAlpha = alpha
  bx.fillStyle   = grad
  bx.beginPath()
  bx.moveTo(cx - w / 2, baseY)
  bx.bezierCurveTo(
    cx - w * 0.52, baseY - h * 0.32,
    cx + lean - w * 0.38, baseY - h * 0.66,
    cx + lean, baseY - h
  )
  bx.bezierCurveTo(
    cx + lean + w * 0.38, baseY - h * 0.66,
    cx + w * 0.52, baseY - h * 0.32,
    cx + w / 2, baseY
  )
  bx.closePath()
  bx.fill()
  bx.restore()
}

// ── Main draw ─────────────────────────────────────────────────────────
function drawBonfire() {
  const fx = BX
  const fy = BY

  // flicker signals — different frequencies for organic feel
  const f1 = Math.sin(tick * 0.088) * 0.10 + Math.sin(tick * 0.173) * 0.06
  const f2 = Math.sin(tick * 0.112 + 1.1) * 0.09 + Math.sin(tick * 0.197 + 2.3) * 0.05
  const f3 = Math.sin(tick * 0.071 + 2.0) * 0.08 + Math.sin(tick * 0.143 + 0.7) * 0.04

  // ── Wide ground glow ──────────────────────────────────────────────
  const glowPulse = 1 + f1 * 0.12
  const glowRX = 200 * S * glowPulse
  const glowRY = 70  * S * glowPulse
  const glow   = bx.createRadialGradient(fx, fy + 8 * S, 2, fx, fy + 8 * S, glowRX)
  glow.addColorStop(0,   `rgba(255, 140, 28, 0.28)`)
  glow.addColorStop(0.35,`rgba(220, 80, 10, 0.16)`)
  glow.addColorStop(0.7, `rgba(160, 40,  5, 0.08)`)
  glow.addColorStop(1,   `rgba(0,   0,   0, 0)`)
  bx.save()
  bx.beginPath()
  bx.ellipse(fx, fy + 8 * S, glowRX, glowRY, 0, 0, Math.PI * 2)
  bx.fillStyle = glow
  bx.fill()
  bx.restore()

  // ── Ash / log pile ────────────────────────────────────────────────
  bx.save()
  // shadow beneath pile
  const shadow = bx.createRadialGradient(fx, fy + 6 * S, 2, fx, fy + 6 * S, 58 * S)
  shadow.addColorStop(0, 'rgba(10, 6, 3, 0.88)')
  shadow.addColorStop(1, 'rgba(10, 6, 3, 0)')
  bx.beginPath()
  bx.ellipse(fx, fy + 6 * S, 56 * S, 17 * S, 0, 0, Math.PI * 2)
  bx.fillStyle = shadow
  bx.fill()

  // main pile body
  bx.globalAlpha = 0.92
  bx.beginPath()
  bx.ellipse(fx, fy, 46 * S, 13 * S, 0, 0, Math.PI * 2)
  bx.fillStyle = '#3a2b1a'
  bx.fill()

  bx.beginPath()
  bx.ellipse(fx - 9 * S, fy - 4 * S, 30 * S, 9 * S, -0.28, 0, Math.PI * 2)
  bx.fillStyle = '#4c3620'
  bx.fill()

  bx.beginPath()
  bx.ellipse(fx + 11 * S, fy - 3 * S, 27 * S, 8 * S, 0.22, 0, Math.PI * 2)
  bx.fillStyle = '#3e2c18'
  bx.fill()

  // surface ash highlights
  bx.globalAlpha = 0.38
  bx.beginPath()
  bx.ellipse(fx - 4 * S, fy - 5 * S, 18 * S, 4 * S, -0.1, 0, Math.PI * 2)
  bx.fillStyle = '#a08060'
  bx.fill()
  bx.restore()

  // ── Sword ─────────────────────────────────────────────────────────
  const bladeH   = 155 * S
  const bladeW   =   5 * S
  const guardW   =  32 * S
  const guardH   =   5 * S
  const handleH  =  34 * S
  const handleW  = 4.5 * S
  const pommelR  = 5.5 * S
  const swordTop = fy - bladeH

  bx.save()
  bx.globalAlpha = 0.94

  // blade — tapered trapezoid, silver gradient
  const bladeGrad = bx.createLinearGradient(fx - bladeW, 0, fx + bladeW, 0)
  bladeGrad.addColorStop(0,    '#7a7e88')
  bladeGrad.addColorStop(0.28, '#c8ccd4')
  bladeGrad.addColorStop(0.5,  '#eaeef6')
  bladeGrad.addColorStop(0.72, '#b8bcc4')
  bladeGrad.addColorStop(1,    '#7a7e88')
  bx.fillStyle = bladeGrad
  bx.beginPath()
  bx.moveTo(fx - bladeW / 2, fy - 8 * S)
  bx.lineTo(fx + bladeW / 2, fy - 8 * S)
  bx.lineTo(fx + bladeW * 0.18, swordTop)
  bx.lineTo(fx - bladeW * 0.18, swordTop)
  bx.closePath()
  bx.fill()

  // blade fuller (central groove)
  bx.globalAlpha = 0.3
  bx.fillStyle = '#5a5e68'
  bx.beginPath()
  bx.moveTo(fx - 0.8 * S, fy - 14 * S)
  bx.lineTo(fx + 0.8 * S, fy - 14 * S)
  bx.lineTo(fx + 0.3 * S, swordTop + 20 * S)
  bx.lineTo(fx - 0.3 * S, swordTop + 20 * S)
  bx.closePath()
  bx.fill()

  // crossguard
  bx.globalAlpha = 0.94
  const guardY = fy - 16 * S - guardH
  bx.fillStyle = '#6a5a3a'
  bx.beginPath()
  bx.roundRect(fx - guardW / 2, guardY, guardW, guardH, [3, 3, 1, 1])
  bx.fill()
  // highlight on guard
  bx.globalAlpha = 0.55
  bx.fillStyle = '#b09868'
  bx.beginPath()
  bx.roundRect(fx - guardW / 2 + 2, guardY + 1, guardW - 4, 2, 1)
  bx.fill()

  // handle
  bx.globalAlpha = 0.94
  const handleGrad = bx.createLinearGradient(fx - handleW, 0, fx + handleW, 0)
  handleGrad.addColorStop(0,    '#4a3224')
  handleGrad.addColorStop(0.45, '#8a6a4a')
  handleGrad.addColorStop(1,    '#4a3224')
  bx.fillStyle = handleGrad
  const handleY = guardY - handleH
  bx.beginPath()
  bx.roundRect(fx - handleW / 2, handleY, handleW, handleH, 2)
  bx.fill()

  // handle wrap
  bx.strokeStyle = 'rgba(20, 12, 6, 0.55)'
  bx.lineWidth = 1.4
  for (let i = 0; i < 5; i++) {
    const ly = handleY + handleH - 5 * S - i * 6.5 * S
    bx.beginPath()
    bx.moveTo(fx - handleW / 2, ly)
    bx.lineTo(fx + handleW / 2, ly)
    bx.stroke()
  }

  // pommel
  bx.globalAlpha = 0.94
  const pommelY = handleY - pommelR
  bx.beginPath()
  bx.arc(fx, pommelY, pommelR, 0, Math.PI * 2)
  const pommelGrad = bx.createRadialGradient(fx - 1.5 * S, pommelY - 1.5 * S, 0.5, fx, pommelY, pommelR)
  pommelGrad.addColorStop(0, '#c8a86a')
  pommelGrad.addColorStop(1, '#6a5430')
  bx.fillStyle = pommelGrad
  bx.fill()
  bx.strokeStyle = '#5a4428'
  bx.lineWidth   = 1
  bx.stroke()

  bx.restore()

  // ── Flames — drawn from deep/wide to narrow/bright ────────────────

  // Layer 1 — outer deep red base, wide and low
  for (let i = 0; i < 4; i++) {
    const lean = Math.sin(tick * 0.058 + i * 1.5) * 14 * S
    const w    = (52 + i * 7) * S * (1 + f1 * 0.18)
    const h    = (80 + i * 22) * S * (1 + f2 * 0.14)
    const g    = bx.createLinearGradient(fx, fy, fx + lean * 0.4, fy - h)
    g.addColorStop(0,    'rgba(180, 28,  4, 0.80)')
    g.addColorStop(0.3,  'rgba(220, 60,  8, 0.62)')
    g.addColorStop(0.65, 'rgba(240, 110, 18, 0.30)')
    g.addColorStop(1,    'rgba(255, 180, 50, 0)')
    drawFlame(fx, fy, w, h, lean, g, 0.72)
  }

  // Layer 2 — orange mid-flames
  for (let i = 0; i < 5; i++) {
    const lean = Math.sin(tick * 0.076 + i * 0.95 + 0.6) * 11 * S
    const w    = (28 + i * 5) * S * (1 + f2 * 0.16)
    const h    = (115 + i * 14) * S * (1 + f1 * 0.11)
    const g    = bx.createLinearGradient(fx, fy, fx + lean * 0.4, fy - h)
    g.addColorStop(0,    'rgba(255, 90,  10, 0.88)')
    g.addColorStop(0.28, 'rgba(255, 138, 22, 0.72)')
    g.addColorStop(0.6,  'rgba(255, 188, 52, 0.38)')
    g.addColorStop(1,    'rgba(255, 228, 120, 0)')
    drawFlame(fx, fy, w, h, lean, g, 0.78)
  }

  // Layer 3 — bright inner core, tallest flames
  for (let i = 0; i < 3; i++) {
    const lean = Math.sin(tick * 0.104 + i * 0.78 + 1.2) * 8 * S
    const w    = (14 + i * 4) * S * (1 + f3 * 0.18)
    const h    = (160 + i * 18) * S * (1 + f2 * 0.10)
    const g    = bx.createLinearGradient(fx, fy - 4 * S, fx + lean * 0.3, fy - 4 * S - h)
    g.addColorStop(0,    'rgba(255, 220, 100, 0.92)')
    g.addColorStop(0.22, 'rgba(255, 200, 60,  0.78)')
    g.addColorStop(0.55, 'rgba(255, 160, 30,  0.42)')
    g.addColorStop(1,    'rgba(255, 220, 120, 0)')
    drawFlame(fx, fy - 4 * S, w, h, lean, g, 0.84)
  }

  // Layer 4 — white-hot tip
  const tipLean = Math.sin(tick * 0.128 + 0.4) * 5 * S
  const tipH    = 195 * S * (1 + f1 * 0.07)
  const tg      = bx.createLinearGradient(fx, fy - 8 * S, fx + tipLean * 0.2, fy - 8 * S - tipH)
  tg.addColorStop(0,    'rgba(255, 252, 220, 0.90)')
  tg.addColorStop(0.18, 'rgba(255, 240, 180, 0.70)')
  tg.addColorStop(0.5,  'rgba(255, 200, 80,  0.32)')
  tg.addColorStop(1,    'rgba(255, 220, 100, 0)')
  drawFlame(fx, fy - 8 * S, 9 * S * (1 + f3 * 0.14), tipH, tipLean, tg, 0.80)
}

// ── Loop ──────────────────────────────────────────────────────────────
function bonfireLoop() {
  bx.clearRect(0, 0, BW, BH)
  tick++
  drawBonfire()
  requestAnimationFrame(bonfireLoop)
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  bonfireLoop()
}
