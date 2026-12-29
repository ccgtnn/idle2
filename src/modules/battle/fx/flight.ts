import { type Event, palette } from './score'
import { type Point, type Light, type Brush, clamp, noise, line, star, ring, crescent, tau } from './light'

// A local x-axis along the shot keeps texture width independent of arena aspect ratio.
function bolt(c: Brush, length: number, seed: number, width: number) {
  const n = Math.ceil(length / 11)
  c.beginPath()
  c.moveTo(0, 0)
  for (let i = 1; i < n; i++) {
    const x = (length * i) / n,
      y = (noise(i + seed) - 0.5) * 27
    c.lineTo(x, y)
    if (i % 5 === 1) {
      const h = noise(i * 31 + seed) > 0.5 ? 1 : -1
      c.lineTo(x + 11, y + 18 * h)
      c.lineTo(x + 19, y + 16 * h)
      c.lineTo(x + 28, y + 33 * h)
      c.moveTo(x, y)
    }
  }
  c.lineTo(length, 0)
  line(c, '#264fff45', width * 7)
  line(c, '#54afff94', width * 2.6)
  line(c, '#e6ffff', width)
}

export function flight(light: Light, e: Event, a: Point, b: Point, p: number) {
  const c = light.c,
    [tint, edge] = palette[e.art]
  const d = Math.hypot(a.x - b.x, a.y - b.y)
  if (d < 1 || p >= 1.62) return
  const { art, seed, ultimate } = e
  const dir = seed % 2 ? 1 : -1
  const force = e.size * (e.volley ? 0.73 : ultimate ? 1.17 : 1)
  const curve = dir * Math.min(d * 0.19, 66) * (e.bow ? 0.26 : e.close ? 0.59 : 1)
  const head = clamp(p) ** 1.22,
    tail = clamp((p - 0.62) / 0.98) ** 1.35
  c.save()
  c.translate(a.x, a.y)
  c.rotate(Math.atan2(b.y - a.y, b.x - a.x))
  c.globalAlpha *= clamp((1.61 - p) * 1.75)
  const wave = (x: number) => Math.sin(x * Math.PI)
  const path = (x: number, lane: number) =>
    curve * wave(x) + lane * wave(x) * Math.cos((x * 1.6 - p * 0.6) * tau + seed)
  const x = d * head,
    y = path(head, 0)
  if (art === 'storm') {
    c.globalAlpha *= clamp(p * 4)
    bolt(c, d * clamp(p * 1.55), seed + Math.floor(p * 8) * 51, 1.7 * force)
    light.flare(d * clamp(p * 1.55), 0, 20 * force, art)
    c.restore()
    return
  }
  const wide = art === 'moon' || art === 'spore' || art === 'heal'
  const w = (e.close ? 10 : e.bow ? 5 : wide ? 8 : 7) * force
  // Airbrushed trail, wide outer ribbon and sharp core.
  for (let i = 0; i < 12; i++) {
    const t = i / 12,
      q = tail + (head - tail) * t
    light.glow(d * q, path(q, 0), w * (1.8 + t * 1.7), tint, t * 0.36)
  }
  function ribbon(offset: number, width: number, color: string) {
    c.beginPath()
    for (let j = 0; j <= 28; j++) {
      const t = (14 - Math.abs(14 - j)) / 14
      const q = tail + (head - tail) * t
      c.lineTo(q * d, path(q, offset) + (j > 14 ? -1 : 1) * width * t * (1.2 - t * 0.65))
    }
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  ribbon(0, w * 1.8, tint + '4d')
  ribbon(0, w, tint + 'bc')
  ribbon(0, w * 0.52, edge)
  ribbon(0, w * 0.21, '#fffef5')
  const lane = (wide ? 20 : e.bow ? 4 : 10) * force
  for (const sign of [-1, 1]) {
    ribbon(sign * lane, wide ? 2.4 : 1.2, sign > 0 ? edge : tint)
    if (wide || ultimate) ribbon(sign * lane * 1.23, 1.1, '#fffad4b5')
  }
  for (let i = 0; i < (ultimate ? 26 : 14); i++) {
    const k = seed + i * 31,
      t = noise(k),
      q = tail + (head - tail) * t
    const tx = d * q,
      ty = path(q, 0) + (noise(k + 1) - 0.5) * (1 - t) * 76 * force
    const r = (0.4 + noise(k + 2) * 2.2) * force
    if (art === 'spore') {
      light.glow(tx, ty, r * 3.7, tint, 0.7)
      c.beginPath()
      c.arc(tx, ty, r * 1.4, 0, tau)
      line(c, edge, 1)
    } else star(c, tx, ty, r * (e.close ? 4 : 1.9), r * 0.78, i % 2 ? edge : '#fff')
  }
  c.translate(x, y)
  c.rotate(Math.atan2(curve * Math.PI * Math.cos(Math.PI * head), d))
  c.scale(force, force)
  c.globalAlpha *= clamp((1.15 - p) * 6)
  if (e.bow || art === 'frost') {
    c.beginPath()
    c.moveTo(16, 0)
    c.lineTo(-14, 8)
    c.lineTo(-7, 0)
    c.lineTo(-14, -8)
    c.closePath()
    c.fillStyle = edge
    c.fill()
    line(c, '#fff', 1.25)
    light.glow(0, 0, 32, tint, 0.95)
  } else if (art === 'moon') {
    for (const side of [1, -1]) {
      c.save()
      c.translate(0, side * 12)
      c.rotate(side * 1.05)
      crescent(c, 17, 8, art)
      c.restore()
    }
    light.flare(0, 0, 15, art, p)
  } else if (e.close) {
    c.rotate(Math.PI / 2 + dir * 0.46)
    crescent(c, 23, 11, art)
    light.flare(0, 3, 17, art)
  } else {
    light.flare(0, 0, 22, art, p * 0.7)
    if (art === 'spore' || art === 'star') {
      ring(c, 10, edge, 1.2)
      ring(c, 14, tint, 1, p * 6, p * 6 + 4.2)
    }
    if (art === 'fire') light.glow(0, 0, 40, tint, 0.97)
  }
  c.restore()
}
