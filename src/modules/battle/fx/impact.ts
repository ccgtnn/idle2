import { palette, type Event } from './score'
import { type Light, type Brush, clamp, noise, ease, polygon, crescent, ring, line, star, tau } from './light'

function shards(light: Light, e: Event, p: number, heavy: boolean) {
  const c = light.c,
    [tint, edge] = palette[e.art]
  const n = heavy ? 32 : e.secondary ? 7 : 15
  const drift = e.action === 'mend' || e.action === 'revive' || e.action === 'fall'
  for (let i = 0; i < n; i++) {
    const k = e.seed + i * 53,
      t = clamp((p - noise(k) * 0.11) / (0.55 + 0.45 * noise(k + 1)))
    if (t <= 0 || t >= 1) continue
    const angle = noise(k + 2) * tau
    const d = (8 + (1 - (1 - t) ** 2) * (28 + noise(k + 3) * 63)) * (drift ? 0.78 : 1)
    const x = d * Math.cos(angle),
      y = d * Math.sin(angle) + (drift ? -52 : 24) * t * t
    const r = (0.8 + noise(k + 4) * 2.6) * (1 - t ** 2)
    c.save()
    c.translate(x, y)
    c.globalAlpha *= clamp((1 - t) * 3)
    if (i % 3 === 0) light.glow(0, 0, r * 5, tint, 0.92)
    if (e.art === 'spore' && i % 2) {
      ring(c, r * 1.6, edge, 0.93)
      light.glow(0, 0, r * 3, tint, 0.9)
    } else if (drift || i % 4 === 0) {
      c.rotate(angle + t * 1.8)
      star(c, 0, 0, r * 1.45, r * 2.2, i % 2 ? '#fffde9' : edge)
    } else {
      c.rotate(angle)
      const len = (1 - t) * r * 6
      c.beginPath()
      c.moveTo(-len, 0)
      c.lineTo(0, -r * 0.45)
      c.lineTo(4, 0)
      c.lineTo(0, r * 0.45)
      c.fillStyle = i % 3 === 1 ? tint : edge
      c.fill()
    }
    c.restore()
  }
}

function shield(light: Light, p: number) {
  const c = light.c,
    r = 24 + 29 * ease(clamp(p * 2))
  light.glow(0, 0, r * 1.55, '#297bff', 0.65)
  polygon(c, 6, r, Math.PI / 2)
  c.fillStyle = '#168aff29'
  c.fill()
  line(c, '#4ebeff', 3)
  polygon(c, 6, r * 0.91, Math.PI / 2)
  line(c, '#c3fbff', 1)
  for (let i = 0; i < 6; i++) {
    c.rotate(tau / 6)
    star(c, 0, r, 3, 6, '#bdfeff')
    c.beginPath()
    c.moveTo(0, r)
    c.lineTo(0, r * 0.5)
    c.lineTo(0.433 * r, r * 0.25)
    line(c, '#61bfffaa', 1)
  }
  light.flare(0, -r, 19, 'guard')
}

function bloom(light: Light, p: number) {
  const c = light.c,
    r = 16 + 32 * ease(p)
  light.glow(0, 7, 85, '#06dd87', 0.58)
  c.save()
  c.translate(0, 18 - p * 11)
  c.scale(1, 0.48)
  ring(c, r * 1.27, '#baffbf', 2, p * 4, p * 4 + 5.8)
  ring(c, r * 1.42, '#5bffad', 1, -p * 3, 4 - p * 3)
  for (let i = 0; i < 8; i++) {
    c.rotate(tau / 8)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-23, -r * 0.7, 0, -r * 1.3)
    c.quadraticCurveTo(23, -r * 0.7, 0, 0)
    c.fillStyle = '#53ff9240'
    c.fill()
    line(c, '#a2ffbd', 1.25)
  }
  c.restore()
  for (let i = -1; i <= 1; i++) {
    const x = 32 * i,
      y = 8 - 51 * p + 12 * i,
      r = i ? 5 : 9
    light.glow(x, y, r * 3, '#66ff95', 0.88)
    c.fillStyle = '#e2ffeb'
    c.fillRect(x - r, y - r * 0.27, 2 * r, r * 0.54)
    c.fillRect(x - r * 0.27, y - r, r * 0.54, 2 * r)
  }
}

function ice(c: Brush, p: number) {
  const r = 32 + 30 * ease(p)
  for (let i = 0; i < 6; i++) {
    c.rotate(tau / 6)
    c.beginPath()
    c.moveTo(0, -r)
    c.lineTo(-5, -r * 0.48)
    c.lineTo(0, 0)
    c.lineTo(5, -r * 0.48)
    c.closePath()
    c.fillStyle = '#489bff9a'
    c.fill()
    line(c, '#b6feff', 1)
    c.beginPath()
    c.moveTo(-10, -r * 0.77)
    c.lineTo(0, -r * 0.56)
    c.lineTo(10, -r * 0.77)
    line(c, '#81eaff', 2)
  }
}

export function castSeal(light: Light, e: Event, t: number) {
  const c = light.c,
    [tint, edge] = palette[e.art]
  c.save()
  c.globalAlpha *= clamp((1 - t) * 1.7)
  const r = 34 + 31 * ease(clamp(t * 2.6))
  light.glow(0, 0, 116, tint, 0.5)
  c.rotate(e.seed + t * 1.14)
  ring(c, r, edge, 1.4)
  ring(c, r + 5, tint, 2)
  polygon(c, 3, r)
  line(c, edge + 'aa', 1.4)
  polygon(c, 3, r, Math.PI)
  line(c, edge + 'aa', 1.4)
  for (let i = 0; i < 6; i++) {
    c.rotate(tau / 6)
    ring(c, r - 6, edge, 2.5, 0.12, 0.93)
    light.flare(r, 0, 9 + 3 * Math.cos(t * 12), e.art)
    for (let j = 1; j < 8; j++) {
      c.rotate(tau / 48)
      c.fillStyle = edge
      c.fillRect(r + 5, 0, j % 2 === 0 ? 6 : 3, 1)
    }
    c.rotate((-7 * tau) / 48)
  }
  c.rotate(-t * 2.8)
  if (e.boss) {
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9)
      const h = r * (1.19 + 0.38 * noise(i * 21))
      c.beginPath()
      c.moveTo(-13, -r)
      c.quadraticCurveTo(10, -r - 4, 16, -h)
      c.quadraticCurveTo(15, -r - 7, 10, -r)
      c.fillStyle = '#ff551dd4'
      c.fill()
      line(c, '#ffc952', 1.4)
    }
  }
  if (e.art === 'moon') {
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI)
      c.save()
      c.translate(0, -r - 11)
      crescent(c, r * 0.85, 17, e.art)
      c.restore()
    }
  }
  shards(light, e, t, true)
  c.restore()
}

export function impact(light: Light, e: Event, t: number) {
  const c = light.c,
    [tint, edge] = palette[e.art]
  const big = (e.ultimate && !e.volley) || e.action === 'fall' || e.action === 'revive'
  c.save()
  c.globalAlpha *= clamp((1 - t) * 2.2)
  if (e.action === 'ward' || e.blocked) shield(light, t)
  if (e.action === 'mend' || e.action === 'revive') bloom(light, t)
  else if (e.action === 'bind') {
    c.rotate(t * 1.9)
    for (let i = 0; i < 3; i++) {
      c.rotate(tau / 3)
      ring(c, 41, tint, 3, 0, 1.55)
      light.flare(41, 0, 12, e.art)
    }
  } else if (e.action !== 'ward') {
    const r = 12 + ease(t) * (big ? 75 : 51)
    const a = (e.seed % 2 ? 1 : -1) * (0.4 + (e.seed % 11) * 0.055)
    const hot = clamp(1 - t * 1.8)
    light.glow(0, 0, r * 1.6, tint, 0.65 * (1 - t))
    c.save()
    c.rotate(a)
    c.globalAlpha *= hot * 0.82
    if (!e.secondary) {
      if (e.close || e.art === 'moon' || e.art === 'fire') {
        const n = e.art === 'claw' ? 3 : e.art === 'moon' || big ? 2 : 1
        for (let j = 0; j < n; j++) {
          c.save()
          if (e.art === 'claw') c.translate(0, (j - 1) * 13)
          else if (j) c.rotate(e.art === 'moon' ? Math.PI : 1.65)
          c.translate(0, 14 - t * 54)
          crescent(c, 47 + 36 * ease(t), e.art === 'claw' ? 9 : 19, e.art)
          c.restore()
        }
      } else if (e.art === 'frost') ice(c, t)
      else if (e.art === 'spore') {
        for (let j = 0; j < 5; j++) {
          c.rotate(tau / 5)
          c.save()
          c.translate(r * 0.67, 0)
          ring(c, r * 0.52, edge, 1.35)
          light.glow(0, 0, r * 0.84, tint, 0.8)
          c.restore()
        }
      } else if (e.art === 'star' || e.art === 'storm') {
        star(c, 0, 0, r * 0.98, r * 1.42, edge)
        c.rotate(0.79)
        star(c, 0, 0, r * 0.87, r * 1.2, '#fcfbff')
      }
    }
    light.flare(0, 0, (e.secondary ? 15 : 29) * (0.45 + hot * 0.75), e.art, -a * 0.83)
    c.restore()
    if (big || (!e.volley && (e.art === 'fire' || e.art === 'storm'))) {
      c.save()
      c.globalAlpha *= 1 - t
      ring(c, r, tint, 4 * (1 - t))
      ring(c, r + 5, edge, 1, t * 5, t * 5 + 4)
      c.restore()
    }
  }
  shards(light, e, t, big)
  c.restore()
}
