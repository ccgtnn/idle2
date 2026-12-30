import { Combat } from './combat'
import { cast, pulse } from './skills'
import type { Input } from './model'
const control = ['stun', 'root', 'mute', 'disarm', 'taunt', 'lock']
export class Fight extends Combat {
  step() {
    if (this.outcome !== 'playing') return
    if (this.cues) this.cues.length = 0
    this.t++
    const t = this.t
    for (const unit of this.units) unit.beginTick(t)
    const orders = this.commandsAt?.(t) ?? 0
    for (const a of this.units)
      if (!a.dead) {
        a.stats.alive++
        for (const [k, b] of a.effects)
          if (b.end <= t && k !== 'sleep') {
            if (k === 'bomb' || k === 'knot') {
              this.strike(b.from, a, b.v * (k === 'bomb' ? 1.1 : a.mem.tight ? 1.95 : 1.3), false)
              if (k === 'knot') a.mem.tight = 0
            }
            if (k === 'harbor') {
              const group = this.team(a)
              group.forEach((x) => this.shield(a, x, b.v / group.length / x.max, 40, 'reserve'))
            }
            a.clear(k)
          }
      }
    for (const a of this.units)
      if (!a.dead) {
        if (a.has('sleep') && a.effects.get('sleep')!.end <= t) this.wake(a)
        pulse(this, a)
      }
    this.settle()
    const plans: { slot: number; id: number; run: () => void }[] = []
    for (const a of this.units)
      if (!a.dead) {
        const cc = control.find((k) => a.has(k))
        if (cc) a.src(cc)!.stats.control++
        if (a.has('sleep') || a.has('stun') || a.has('air') || a.mem.wake === t) continue
        a.basic = Math.min(1.25, a.basic + a.rate / 10)
        const auto =
          a.side || !this.input.manual || (orders & (1 << a.slot))
        const k = a.has('mute')
          ? 0
          : a.e >= 100 && auto && t >= a.ready && !a.has('lock')
            ? 3
            : t >= a.first
              ? 1
              : t >= a.second && a.id !== 30
                ? 2
                : 0
        if (!k && (a.basic < 0.999999 || a.has('disarm'))) continue
        const enemies = this.targets(a)
        if (!enemies.length) continue
        if (k === 3) {
          a.e = 0
          a.ready = t + 40
          a.stats.ults++
          this.cues?.push({ kind: 'ultimate', from: a, to: a, amount: 0 })
          a.stats.firstUlt ||= t
        }
        if (k === 1) a.first = t + 60
        if (k === 2) a.second = t + 90
        if (!k) {
          a.basic -= 1
          a.energy(10)
        }

        plans.push({ slot: a.slot, id: a.id, run: () => cast(this, a, k, enemies) })
      }
    if (plans.length) {
      for (const u of this.units) {
        u.frozenRow = u.row
        u.frameEnergy = u.e
        u.framePower = u.power
        u.resonance = u.src('resonance')
      }
      this.pending = []
      // Contested single-use effects follow formation slot, then skill owner, never the team label.
      plans.sort((a, b) => a.slot - b.slot || a.id - b.id)
      for (const plan of plans) plan.run()
      for (const u of this.units) u.frozenRow = undefined
      this.commitPlans()
    }
    this.settle()
    for (const a of this.units) a.rememberHealth(t)
  }
}
export function simulate(input: Input, trace = false) {
  const b = new Fight(input, trace)
  while (b.outcome === 'playing') b.step()
  return {
    winner: b.outcome,
    ticks: b.t,
    log: b.log,
    stats: b.units.map((a) => ({ ...a.stats, side: a.side, slot: a.slot, id: a.id, hp: a.hp })),
  }
}
