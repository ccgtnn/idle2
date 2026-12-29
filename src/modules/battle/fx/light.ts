import type { Art } from './score'
import { palette } from './score'
export type Point = { x: number; y: number }
export type Brush = CanvasRenderingContext2D
export const tau = 2 * Math.PI
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const ease = (v: number) => 1 - (1 - v) ** 3
export function noise(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
// Cache a small set of bloom stamps per canvas instead of blurring full-screen layers.
export class Light {
  private cache = new Map<string, HTMLCanvasElement>()
  constructor(readonly c: Brush) {}
  glow(x: number, y: number, r: number, color: string, opacity: number, ry = r) {
    if (opacity <= 0 || r <= 0 || ry <= 0) return
    let tile = this.cache.get(color)
    if (!tile) {
      tile = this.c.canvas.ownerDocument.createElement('canvas')
      tile.width = tile.height = 96
      const b = tile.getContext('2d')!
      const g = b.createRadialGradient(48, 48, 0, 48, 48, 48)
      for (const [p, a] of [
        [0, 'ff'],
        [0.08, 'ec'],
        [0.2, 'b4'],
        [0.4, '60'],
        [0.7, '18'],
        [1, '00'],
      ] as const)
        g.addColorStop(p, color + a)
      b.fillStyle = g
      b.fillRect(0, 0, 96, 96)
      this.cache.set(color, tile)
    }
    const c = this.c,
      alpha = c.globalAlpha
    c.globalAlpha = alpha * clamp(opacity)
    c.drawImage(tile, x - r, y - ry, 2 * r, 2 * ry)
    c.globalAlpha = alpha
  }
  flare(x: number, y: number, r: number, art: Art, angle = 0) {
    const c = this.c,
      [tint, edge] = palette[art]
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    this.glow(0, 0, r * 1.45, tint, 0.8)
    this.glow(0, 0, r * 1.8, edge, 0.76, r * 0.105)
    this.glow(0, 0, r * 0.12, edge, 0.82, r)
    star(c, 0, 0, r, 0.47 * r, '#fffde4')
    c.restore()
  }
}
export function star(c: Brush, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(x - w, y)
  c.quadraticCurveTo(x, y, x, y - h)
  c.quadraticCurveTo(x, y, x + w, y)
  c.quadraticCurveTo(x, y, x, y + h)
  c.quadraticCurveTo(x, y, x - w, y)
  c.fill()
}
export function line(c: Brush, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
export function ring(c: Brush, r: number, color: string, width: number, a = 0, b = tau) {
  c.beginPath()
  c.arc(0, 0, r, a, b)
  line(c, color, width)
}
export function polygon(c: Brush, n: number, r: number, angle = 0) {
  c.beginPath()
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + angle
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  c.closePath()
}
// Convex, tapered edge with a separate white filament and a translucent brush skirt.
export function crescent(c: Brush, r: number, w: number, art: Art) {
  const [tint, edge] = palette[art]
  const g = c.createLinearGradient(-r, 0, r, 0)
  g.addColorStop(0, tint + '00')
  g.addColorStop(0.31, tint + 'c8')
  g.addColorStop(0.54, edge)
  g.addColorStop(0.86, tint + '87')
  g.addColorStop(1, tint + '00')
  for (const [k, color] of [
    [1.9, tint + '43'],
    [1, g],
    [0.28, '#fffceb'],
  ] as const) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(-r, 0.43 * r)
    c.quadraticCurveTo(0, -0.43 * r, r, 0.43 * r)
    c.quadraticCurveTo(0, -0.43 * r + w * k, -r, 0.43 * r)
    c.fill()
  }
  for (let i = 1; i <= 3; i++) {
    c.beginPath()
    c.moveTo(-r * (1 - i * 0.04), 0.42 * r - i * 3)
    c.quadraticCurveTo(-0.2 * r, -0.39 * r - i * 6, r * 0.94, 0.36 * r)
    line(c, i === 1 ? edge : tint + '90', 1.25 / i)
  }
}
