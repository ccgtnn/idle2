import { type Event, palette } from './score'
import { type Point, Light, clamp, noise, star } from './light'
import { flight } from './flight'
import { castSeal, impact } from './impact'

export type Focus = Point & { radius: number }
export type Moment = { event: Event; start: number }
export const alive = (m: Moment, ms: number) => ms - m.start < m.event.travel + m.event.tail

function fireflies(light: Light, w: number, h: number, ms: number) {
  const c = light.c
  for (let i = 1; i <= 44; i++) {
    const k = i * 19,
      t = ms * 0.001
    const life = (noise(k) + t * (0.052 + noise(k + 1) * 0.07)) % 1
    const x = noise(k + 2) * w + Math.sin(t * 0.57 + i) * 18,
      y = (1 - life) * h
    const pulse = Math.sin(Math.PI * life) * (0.58 + 0.4 * Math.sin(i + t * 2.4))
    const r = (0.52 + noise(k + 5) * 1.25) * pulse
    const color = i % 3 === 0 ? '#4cdfff' : '#ffae46'
    light.glow(x, y, r * 6, color, 0.7)
    star(c, x, y, r, r * 1.42, '#ffe9bc')
  }
}

// Draw travelling objects first, then local impacts. All positions are CSS pixels.
export function paint(
  light: Light,
  points: Map<number, Focus>,
  list: Moment[],
  ms: number,
  w: number,
  h: number,
  ambient: boolean,
) {
  const c = light.c
  c.clearRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  if (ambient) fireflies(light, w, h, ms)
  const scale = Math.min(1.26, w / 390, h / 620)
  const density = clamp((list.length - 5) / 12)
  const active = new Set<number>()
  for (const { event: e, start } of list) {
    const a = points.get(e.source),
      b = points.get(e.target)
    if (!a || !b || !e.travel) continue
    const p = (ms - start) / e.travel
    if (p > 1.62) continue
    c.save()
    c.translate(a.x, a.y)
    c.scale(scale, scale)
    c.globalAlpha = (e.ultimate ? 0.9 : 0.82) * (1 - 0.36 * density)
    active.add(e.source)
    active.add(e.target)
    const d = { x: (b.x - a.x) / scale, y: (b.y - a.y) / scale }
    if (p < 0.85) {
      light.glow(0, 0, 54, palette[e.art][0], 0.63 * (1 - p))
      light.flare(0, 0, 18 * (1 - p), e.art, e.seed + p * 1.5)
    }
    flight(light, e, { x: 0, y: 0 }, d, p)
    c.restore()
  }
  for (const { event: e, start } of list) {
    const b = points.get(e.target)
    if (!b) continue
    const t = clamp((ms - start - e.travel) / e.tail)
    if (t <= 0 || t >= 1) continue
    c.save()
    c.translate(b.x, b.y)
    active.add(e.target)
    const factor =
      e.action === 'cast'
        ? (b.radius + 14 * scale) / 65
        : Math.min(e.size * scale, b.radius / 41) * (1 - 0.21 * density)
    c.scale(factor, factor)
    c.globalAlpha = (e.ultimate ? 0.91 : 0.85) * (1 - 0.46 * density) * (e.secondary ? 0.76 : 1)
    if (e.action === 'cast') castSeal(light, e, t)
    else impact(light, e, t)
    c.restore()
  }
  // Limit additive overexposure where several ribbons land on the same face.
  c.globalCompositeOperation = 'destination-out'
  for (const id of active) {
    const { x, y, radius } = points.get(id)!
    light.glow(x, y, radius * 1.68, '#ffffff', 0.48 + 0.32 * density)
  }
  c.globalCompositeOperation = 'source-over'
}
