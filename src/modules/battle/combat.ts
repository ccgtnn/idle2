import { Unit, validate, lastTick, weak, adjacent, type Input } from './model'

const control = ['stun', 'root', 'mute', 'disarm', 'taunt', 'lock']
// The viewer opts into one step of resolved events, never part of a save or replay.
export type Cue = { kind: 'hit' | 'heal' | 'block' | 'ultimate'; from: Unit; to: Unit; amount: number }
export class Combat {
  cues?: Cue[]
  t = 0
  // Linear pressure in the final 30 seconds. Shared by both sides.
  get pressure() {
    return Math.min(1, Math.max(0, (this.t - 600) / 200))
  }
  pending?: (() => void)[]
  private transfers: (() => void)[] = []
  private friendly: (() => void)[] = []
  private traps: (() => void)[] = []
  private hostile: (() => void)[] = []
  commitPlans() {
    const changes = this.pending!
    for (const run of changes) run()
    this.pending = undefined
    for (const run of this.transfers) run()
    this.transfers.length = 0
    for (const run of this.friendly) run()
    for (const run of this.hostile) run()
    for (const run of this.traps) run()
    this.friendly.length = this.hostile.length = this.traps.length = 0
  }
  trap(run: () => void) {
    if (this.pending) this.traps.push(run)
    else run()
  }
  debuff(run: () => void) {
    if (this.pending) this.hostile.push(run)
    else run()
  }
  steal(a: Unit, u: Unit) {
    const amount = Math.min(20, this.pending ? u.frameEnergy : u.e)
    const take = () => {
      const stolen = Math.min(amount, u.e)
      u.energy(-stolen)
      if (this.pending) this.transfers.push(() => a.energy(stolen))
      else a.energy(stolen)
    }
    this.afterPlans(take)
  }
  afterPlans(run: () => void) {
    if (this.pending) this.pending.push(run)
    else run()
  }
  units: Unit[]
  log: string[] = []
  hits: (() => void)[] = []
  penalties: (() => void)[] = []
  heals: (() => void)[] = []
  returns: (() => void)[] = []
  readonly commandsAt?: (tick: number) => number
  constructor(
    public input: Input,
    public trace = false,
  ) {
    this.commandsAt = validate(input)
    this.units = input.teams.flatMap((team, s) => team.flatMap((p, i) => (p ? [new Unit(p, s, i)] : [])))
    // One independent stream per slot. Flipping bit 31 exchanges the two
    // banks for a paired replay, never the initiative or execution order.
    for (const u of this.units) {
      let x = (input.seed & 0x7fffffff) ^ Math.imul(1 + u.slot + 5 * (u.side ^ (input.seed >>> 31)), 0x9e3779b9)
      x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
      x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
      u.stream = (x ^ (x >>> 16)) >>> 0
    }
  }
  note(a: Unit, msg: string) {
    if (this.trace)
      this.log.push(
        (this.t / 10).toFixed(1) + ' ' + (a.side ? 'Б' : 'А') + (a.slot + 1) + ' ' + a.name + ' · ' + msg,
      )
  }
  roll(a: Unit) {
    a.stream = (Math.imul(a.stream, 1664525) + 1013904223) >>> 0
    return a.stream / 4294967296
  }
  team(a: Unit, enemy = false) {
    return this.units.filter((u) => !u.dead && (u.side !== a.side) === enemy)
  }
  targets(a: Unit) {
    const all = this.team(a, true).filter((u) => !u.has('air')),
      visible = all.filter((u) => !u.has('hide') || u.has('seen'))
    const list = visible.length ? visible : all
    const prefer = a.src('duel') ?? a.src('taunt')
    return list.sort(
      (x, y) =>
        +(y === prefer) - +(x === prefer) ||
        x.row - y.row ||
        Math.abs((x.slot % 2) - (a.slot % 2)) - Math.abs((y.slot % 2) - (a.slot % 2)) ||
        x.slot - y.slot,
    )
  }
  put(a: Unit, u: Unit, k: string, d: number, v = 1, bad = a.side !== u.side) {
    if (this.pending) {
      const queue = bad ? this.hostile : this.friendly
      queue.push(() => this.put(a, u, k, d, v, bad))
      return
    }
    if (bad) {
      const cc = control.includes(k)
      if (u.has('ward') || (cc && u.has('immune')) || (k === 'root' && u.has('free'))) {
        if (cc && (u.mem.ward ?? 0) <= this.t) {
          u.energy(12)
          u.mem.ward = this.t + 30
        }
        u.clear('ward')
        return
      }
      if (k === 'stun' && u.has('resist')) return
      if (cc && u.id === 74) {
        this.put(a, u, 'slow', 20, 0.2)
        return
      }
      if (['strip', 'slow', 'weak', 'blind'].includes(k) && u.has('invert')) {
        this.team(u).forEach((x) => x.clear('invert'))
        this.put(u, a, k, d, v)
        return
      }
    }
    if (k === 'slow' && v < u.val(k)) return
    if (k === 'slow' && u.has('link'))
      for (const x of this.team(u))
        if (x !== u && x.has('link') && x.val(k) < v) x.effects.set(k, { end: this.t + d, v, from: a, bad })
    if (k === 'slow' && this.team(a).some((x) => x.id === 34)) this.put(a, u, 'drain', d, 0.2)
    if (k === 'poison' && u.has('antidote')) return
    u.effects.set(k, { from: a, end: this.t + d, v, bad })
    if (k === 'stun') this.put(a, u, 'resist', d + 20, 1, false)
    if (k === 'strip' || k === 'pack' || k === 'melt') {
      const dara = this.team(a).find((x) => x.id === 17)
      if (dara && !u.mem.dara && u.val('strip') + u.val('pack') + u.val('melt') >= 0.25) {
        u.mem.dara = 1
        this.team(a).forEach((x) => x.energy(6))
      }
    }
  }
  shield(a: Unit, u: Unit, p: number, d: number, key = 'shield') {
    if (this.pending) {
      this.friendly.push(() => this.shield(a, u, p, d, key))
      return
    }
    const k = '#' + key + a.slot
    const v = Math.min(p * u.max, 0.4 * u.max - u.shields + u.val(k))
    if (v > 0) this.put(a, u, k, d, v)
  }
  heal(a: Unit, u: Unit, n: number, direct = true) {
    this.heals.push(() => {
      if (u.dead) return
      if (a.id === 29) u.clear('wound')
      const wanted = n * (1 - this.pressure) * (1 - u.val('wound')),
        gain = Math.max(0, Math.min(wanted, u.max - u.hp))
      u.hp += gain
      a.stats.healing += gain
      if (gain > 0) this.cues?.push({ kind: 'heal', from: a, to: u, amount: gain })
      if (direct && wanted > gain) {
        const cook = this.team(a).find((x) => x.id === 20)
        if (cook) cook.mem.pot = Math.min(3 * cook.atk, (cook.mem.pot || 0) + wanted - gain)
        if (a.id === 60) this.shield(a, u, Math.min(0.1, (wanted - gain) / u.max), 40)
      }
    })
  }
  wake(u: Unit) {
    if (!u.has('sleep')) return
    u.clear('sleep')
    u.mem.wake = this.t
    this.note(u, 'пробуждение')
    const target = this.targets(u).find((x) => x.slot === u.mem.who) ?? this.targets(u)[0]
    if (!target) return
    const group = u.mem.deep ? this.targets(u).filter((x) => x.row === target.row) : [target]
    for (const x of group) {
      if (u.mem.deep) this.put(u, x, 'stun', 20)
      const damage = u.mem.deep ? 1.7 : u.id === 65 ? 1.6 : 1.4 + 0.4 * Math.floor((this.t - u.mem.sleep) / 10)
      this.returns.push(() => this.damage(u, x, u.power * damage * this.factor(u, x), false))
    }
    u.mem.deep = 0
  }
  factor(a: Unit, u: Unit, pierce = 0) {
    const k = 200 * a.g
    return k / (k + u.armor * (1 - Math.min(0.6, pierce + a.val('pierce'))))
  }
  strike(a: Unit, u: Unit, m: number, direct = true, pierce = 0, drain = false) {
    const power = a.power
    const queue = !direct && this.pending ? this.penalties : this.hits
    queue.push(() => {
      if (u.dead || u.has('air')) return
      const allies = this.team(u),
        ranged = a.ranged
      if (u.has('prey') && u.src('prey') !== a && direct) {
        m += 0.6
        u.clear('prey')
      }
      if (direct && u.has('pillow')) {
        m *= 0.6
        u.clear('pillow')
      }
      if (direct) {
        if (u.has('block')) {
          const guard = u.src('block')!
          u.clear('block')
          if ((guard.mem.block || 0) <= this.t) {
            guard.second = this.t + 1
            guard.mem.block = this.t + 60
          }
          return
        }
        if (u.has('parry')) {
          u.clear('parry')
          u.mem.parry = Math.min(3, (u.mem.parry || 0) + 1)
          this.returns.push(() => this.damage(u, a, u.power * 0.9 * this.factor(u, a), false))
          return
        }
        if (
          (u.id === 67 && !u.mem.dodged) ||
          u.has('evade') ||
          (ranged && (u.has('wind') || u.has('bounce'))) ||
          this.roll(a) < u.val('dodge') + a.val('blind') - a.val('aim')
        ) {
          if (ranged && (u.has('bounce') || (u.id === 67 && !u.mem.bounced))) {
            u.mem.bounced = 1
            this.returns.push(() => this.damage(u, a, power * m * 0.8 * this.factor(u, a), false))
          }
          u.mem.dodged = 1
          u.clear('wind', 'bounce')
          if (u.id === 31) u.basic += 0.4
          if (this.team(a).some((x) => x.id === 13)) this.put(a, a, 'retry', 60, 0.8)
          return
        }
      }
      const marked = u.src('packMark')
      if (direct && marked && !u.has('hunter' + a.slot)) {
        this.put(marked, u, 'hunter' + a.slot, 60)
        this.put(
          marked,
          u,
          'pack',
          Math.max(1, u.effects.get('packMark')!.end - this.t),
          Math.min(0.3, u.val('pack') + 0.06),
        )
      }
      let n = power * m * this.factor(a, u, pierce) * (direct ? 0.95 + 0.1 * this.roll(a) : 1)
      n *=
        1 +
        (ranged ? u.val('exposed') : u.has('root') && this.team(a).some((x) => x.id === 7) ? 0.25 : 0) +
        u.val('sample')
      if (ranged && allies.some((x) => x.id === 66 && this.t - (x.mem.moved || 0) >= 20)) n *= 0.9
      if (a.id === 33 && this.targets(u)[0] !== a) n *= 1.25

      n *= 1 - u.val('cover')
      if (u.has(ranged ? 'rangeGuard' : 'closeGuard')) n *= 0.75
      if (direct && u.has('specimen'))
        this.put(
          u.src('specimen')!,
          u,
          'sample',
          u.effects.get('specimen')!.end - this.t,
          Math.min(0.12, u.val('sample') + 0.03),
        )
      if (direct && u.has('hot') && (u.mem.hot || 0) <= this.t) {
        const smith = u.src('hot')!
        u.mem.hot = this.t + 10
        this.returns.push(() => this.damage(smith, u, 0.45 * smith.atk * this.factor(smith, u), false))
      }
      const dealt = this.damage(a, u, n * (1 + 2 * this.pressure), direct)
      if (drain) this.heal(a, a, Math.min(0.15 * a.max, dealt / 2))
    })
  }
  damage(a: Unit, u: Unit, n: number, direct: boolean) {
    if (u.dead || n <= 0) return 0
    const party = this.team(u)
    if (direct) {
      const guard = u.src('guard')
      if (guard && !guard.dead && guard !== u) {
        const share = n * u.val('guard')
        n -= share
        if (u.val('guard') >= 0.3) u.effects.get('guard')!.v = Math.min(0.5, u.val('guard') + 0.05)
        this.damage(a, guard, share, false)
      }
      const harbor = party.find((x) => x.has('harbor'))
      if (harbor) {
        const amount = Math.min(n / 2, harbor.val('harbor'))
        harbor.effects.get('harbor')!.v -= amount
        harbor.stats.absorb += amount
        n -= amount
      }
    }
    const before = n
    for (const [k, b] of u.effects)
      if (k.startsWith('#') && n > 0) {
        const used = Math.min(n, b.v)
        n -= used
        b.v -= used
        b.from.stats.absorb += used
        if (k.startsWith('#honey') && u.has('honeyReady') && (u.mem.honey || 0) <= this.t) {
          u.mem.honey = this.t + 10
          this.heal(b.from, u, 0.45 * b.from.atk)
          if ((u.mem.portions = (u.mem.portions || 0) + 1) % 3 === 0) this.clean(u)
        }
        if (!b.v) {
          u.clear(k)
          if (k.startsWith('#buoy'))
            party.filter((x) => x.row === u.row).forEach((x) => this.heal(b.from, x, 0.85 * b.from.atk))
          if (k.startsWith('#honey')) u.mem.broken = this.t
          if (k.startsWith('#decoy')) this.returns.push(() => this.put(b.from, a, 'blind', 30, 0.5))
        }
      }
    const blocked = before - n
    if (blocked > 0) {
      this.cues?.push({ kind: 'block', from: a, to: u, amount: blocked })
      u.mem['shield' + this.t] = (u.mem['shield' + this.t] || 0) + blocked
      const petra = party.find((x) => x.id === 36)
      if (direct && petra && (u === petra || u.has('reflect')))
        this.returns.push(() => this.damage(petra, a, blocked * 0.3, false))
    }
    if (direct && u.has('comb')) {
      const m = u.src('comb')!
      u.clear('comb')
      this.heal(m, u, 0.9 * m.atk)
      adjacent(party, u)
        .slice(0, 2)
        .forEach((x) => this.heal(m, x, 0.55 * m.atk))
    }
    const loss = Math.min(u.hp, Math.round(n))
    u.hp -= loss
    if (loss > 0) this.cues?.push({ kind: 'hit', from: a, to: u, amount: loss })
    a.stats.damage += loss
    u.loss[this.t] = (u.loss[this.t] || 0) + loss
    if (loss) {
      const li = party.find((x) => x.id === 69 && !x.mem.save && adjacent(party, x)[0] === u)
      if (li && u.fraction < 0.4) {
        li.mem.save = 1
        this.shield(li, u, 0.18, 50)
      }
      u.mem.last = this.t
      u.mem.who = a.slot
      if (direct) u.energy((50 * loss) / u.max)
      if (u.has('sleep')) this.wake(u)
      if (u.id === 23 && u.fraction < 0.3 && !u.mem.saved) {
        u.mem.saved = 1
        this.heal(u, u, 0.25 * u.max)
      }
      const r = party.find((x) => x.id === 64)
      if (r && !r.mem.rescue && u.fraction < 0.4) {
        r.mem.rescue = 1
        this.heal(r, u, 0.45 * r.atk)
      }
    }
    if (direct) {
      a.mem['hit' + u.row] = this.t
      a.mem.type = a.ranged ? 1 : 0
      const arc = u.src('arc')
      if (arc && loss && (arc.mem.chain || 0) <= this.t) {
        arc.mem.chain = this.t + 10
        for (const x of party)
          if (x !== u && x.src('arc') === arc) {
            const share = loss * u.val('arc')
            this.returns.push(() => this.damage(arc, x, share, false))
          }
      }
    }
    return loss
  }
  detox(u: Unit) {
    if (!u.has('poison')) return
    u.clear('poison')
    const y = this.team(u).find((x) => x.id === 6)
    if (y && (y.mem.detox || 0) <= this.t) {
      y.mem.detox = this.t + 10
      y.mem.dose = Math.min(4, (y.mem.dose || 0) + 1)
    }
  }
  clean(u: Unit, count = 1) {
    if (this.pending) {
      this.friendly.push(() => this.clean(u, count))
      return
    }
    for (const [k, b] of u.effects)
      if (b.bad) {
        if (k === 'poison') this.detox(u)
        else u.clear(k)
        if (!--count) break
      }
  }

  settle() {
    for (const run of this.penalties) run()
    this.penalties.length = 0
    for (const run of this.hits) run()
    for (const run of this.returns) run()
    for (const run of this.heals) run()
    this.hits = []
    this.heals = []
    this.returns = []
    for (const u of this.units)
      if (!u.dead && u.hp <= 0) {
        const healer = this.team(u).find(
          (x) => x.id === 21 && x.hp > 0 && !x.mem.saved && adjacent(this.team(u), x)[0] === u,
        )
        if (healer) {
          u.hp = 1
          healer.mem.saved = 1
          this.note(healer, 'спасение')
          continue
        }
        u.dead = true
        u.effects.clear()
        u.e = 0
        u.mem.fall = this.t
        this.note(u, 'выбыла')
      }
  }
  get outcome() {
    const [a, b] = [0, 1].map((s) => this.units.some((u) => !u.dead && u.side === s))
    return !a && !b ? 'draw' : !a ? 'B' : !b ? 'A' : this.t >= lastTick ? 'draw' : 'playing'
  }
}
