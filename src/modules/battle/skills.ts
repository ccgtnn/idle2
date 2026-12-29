import { Unit, weak, peak, adjacent, catalog } from './model'
import type { Combat as Fight } from './combat'
export function pulse(b: Fight, a: Unit) {
  const t = b.t,
    target = b.targets(a)[0],
    m = a.mem
  if (a.id === 32) m.fort = Math.min(6, Math.floor((t - (m.moved || 0)) / 10))
  if (a.id === 32) b.put(a, a, 'fort', 2, 0.05 * m.fort)
  if (a.id === 35)
    b.put(
      a,
      a,
      'fort',
      2,
      0.08 *
        Math.min(
          5,
          b.team(a, true).reduce((s, u) => s + u.val('knot'), 0),
        ),
    )
  if (t % 10) return
  if (a.has('regen')) b.heal(a, a, a.max * 0.05, false)
  for (const [k, v] of a.effects) {
    if (k === 'poison' || k === 'bleed' || k === 'fire' || k === 'puddle') b.strike(v.from, a, v.v, false)
    if (k === 'hotHeal' || (k === 'plant' && (t % 20 === 0 || a.has('bloom'))))
      b.heal(v.from, a, v.from.atk * v.v, false)
    if (k === 'turret' && target && !a.has('pause')) {
      m.shots = (m.shots || 0) + 1
      b.strike(a, target, m.shots % 5 ? 0.45 : 0.9, false)
    }
  }
}
// No economy, extra actors, cooldown manipulation, nested copies or stateful forms.
const copyable = [
  2, 3, 7, 8, 9, 10, 12, 13, 14, 16, 17, 21, 22, 23, 26, 27, 29, 31, 32, 33, 34, 35, 36, 38, 40, 45, 47, 48, 51,
  52, 53, 54, 55, 57, 59, 60, 61, 62, 63, 64, 66, 67, 68, 69,
]
export function cast(b: Fight, a: Unit, k: number, en: Unit[], id = a.id, scale = 1) {
  const t = b.t,
    m = a.mem,
    team = b.team(a),
    other = team.filter((u) => u !== a),
    r = weak(team),
    w = r[0],
    near = adjacent(team, a)[0] ?? a
  const e = en[0],
    far = en.at(-1)!,
    front = en.filter((x) => x.row === e.row),
    back = en.filter((x) => x.row === far.row),
    friends = team.filter((x) => x.row === a.row)
  const high = peak(en, (x) => b.pending ? x.framePower : x.power),
    charged = peak(en, (x) => b.pending ? x.frameEnergy : x.e),
    mage = en.find((x) => x.role === 'маг') ?? charged
  const put = (u: Unit, key: string, d: number, v = 1) => b.put(a, u, key, Math.max(1, Math.round(d * scale)), v)
  const hit = (u: Unit, v: number, p = 0) => b.strike(a, u, v * scale, true, p)
  const heal = (u: Unit, v: number) => b.heal(a, u, v * scale * a.power)
  const shield = (u: Unit, v: number, d = 50, key = 'shield') => b.shield(a, u, v * scale, d, key)
  const area = (xs: Unit[], v: number) => xs.forEach((x) => hit(x, v))
  const row = (n: number) => team.filter((x) => x.row === n)
  const delay = (u: Unit, n = 10) => {
    const key = u.first <= u.second || u.id === 30 ? 'first' : 'second'
    b.afterPlans(() => { u[key] += n })
  }
  const move = (u: Unit, key = 'back') => {
    if (u.has('root') || u.id === 74) return false
    if (u === a && en.some((x) => x.has('trap'))) {
      const x = find('trap')
      const source = x.src('trap')!
      b.trap(() => b.put(source, a, 'root', 20))
      x.clear('trap')
      return false
    }
    if (u === a && en.some((x) => x.has('barrier'))) return false
    if (u === a && a.has('net')) {
      const source = a.src('net')!
      b.trap(() => b.put(source, a, 'stun', 20))
      a.clear('net')
      return false
    }
    if (u === a) {
      const gate = en.find((x) => x.id === 68 && !x.mem.gate)
      if (gate) {
        gate.mem.gate = 1
        b.trap(() => b.put(gate, a, 'taunt', 30))
        return false
      }
    }
    b.afterPlans(() => u.clear('front', 'back'))
    put(u, key, 40)
    u.mem.moved = t
    if (u.has('knot')) u.mem.tight = 1
    const line = b.team(u, true).find((x) => x.has('line'))
    if (line) {
      line.clear('line')
      b.trap(() => b.put(line, u, 'slow', 30, 0.35))
    }
    return true
  }
  const ally = (n: number) => team.find((x) => x.id === n)
  const find = (key: string) => en.find((x) => x.has(key)) ?? e
  const line = (u: Unit, v: number) => {
    const xs = en.filter((x) => x.slot % 2 === u.slot % 2)
    area(xs, v)
    if (u.has('orbit')) for (const x of en) if (x.has('orbit') && !xs.includes(x)) hit(x, v * 0.5)
  }
  const losses = (x: Unit, n: number) => x.loss.slice(Math.max(0, t - n)).reduce((s, v) => s + v, 0)
  const sleep = (d: number, deep = false) => {
    put(a, 'sleep', d)
    m.sleep = t
    m.deep = +deep
    m.who = -1
  }
  if (scale === 1 && k) {
    b.note(a, k === 3 ? catalog[id][3] : 'авто ' + k)
    const resonance = b.pending ? a.resonance : a.src('resonance')
    if (resonance) b.strike(resonance, a, 0.75, false)
    const l = ally(18)
    if (l) {
      l.mem['skill' + id + '-' + k] = 1
      const keys = Object.keys(l.mem).filter((x) => x.startsWith('skill'))
      if (keys.length >= 3) {
        keys.forEach((x) => delete l.mem[x])
        b.put(l, l, 'fast', 40, 0.3)
      }
    }
    if (k === 3) {
      const luc = other.find((x) => x.id === 28)
      if (luc) luc.mem.light = Math.min(4, (luc.mem.light || 0) + 1)
      if (a.has('plant')) put(a, 'bloom', 40)
    } else {
      const copy = other.find((x) => x.id === 41)
      if (copy && copyable.includes(id) && t >= (copy.mem.record ?? 60)) {
        copy.copies = [{ id, k }, ...copy.copies.filter((x) => x.id !== id || x.k !== k)].slice(0, 2)
      }
    }
  }
  if (k === 0) {
    m.attacks = (m.attacks || 0) + 1
    let target = id === 9 ? weak(en)[0] : e
    if (id === 4 && target.slot !== m.target && (m.hide || 0) <= t) {
      put(a, 'hide', 10)
      m.hide = t + 50
      m.target = target.slot
    }
    if (id === 1 && a.has('duel') && t - (m.last || -99) <= 20)
      put(a, 'duelSpeed', 50, Math.min(0.4, a.val('duelSpeed') + 0.08))
    if (id === 6 && m.attacks % 3 === 0) m.dose = Math.min(4, (m.dose || 0) + 1)
    if (id === 54 && m.attacks === 1) put(target, 'slow', 20, 0.2)
    if (id === 71 && a.has('back') && !a.has('root') && !a.has('taunt')) target = far
    if (target.has('avoidBasic')) return
    hit(
      target,
      1 + a.val('retry') + a.val('dive') + (id === 9 && target.fraction < 0.3 ? 0.2 : 0),
      id === 53 && m.attacks % 3 === 0 ? 0.4 : 0,
    )
    a.clear('retry', 'dive')
    const numa = a.src('partner')
    if (numa && !numa.dead && (m.links = (m.links || 0) + 1) % 3 === 0) {
      b.heal(numa, a, 0.65 * numa.atk)
      if ((numa.mem.link || 0) <= t) {
        numa.mem.link = t + 10
        b.heal(numa, numa, 0.65 * numa.atk)
      }
    }
    return
  }
  const one = k === 1,
    two = k === 2,
    ult = k === 3
  const relic=id===a.id&&scale===1?a.relic:undefined
  switch (id) {
    case 0: {
      const x = find('mark')
      if (one) put(far, 'mark', 80)
      else if (two) {
        hit(x, 1.4)
        delay(x)
      } else {
        if(relic&&t-Math.max(m.last||0,m.aim||0)>=20)b.note(a,relic.name)
        line(x, 1.5 + (relic?.value??0.35) * Math.min(4, Math.floor((t - Math.max(m.last || 0, m.aim || 0)) / 20)))
        m.aim = t
      }
      break
    }
    case 1:
      if (one) {
        put(high, 'taunt', 50)
        b.put(high, a, 'duel', 50, 1, false)
      } else if (two) put(a, 'parry', 30)
      else {
        hit(e, 1)
        hit(e, 1)
        hit(e, 1 + 0.6 * (m.parry || 0))
        m.parry = 0
      }
      break
    case 2:
      if (one) {
        if (move(a)) {
          hit(en.find((x) => x.role === 'стрелок') ?? far, 1.3)
          put(a, 'dive', 50, 0.6)
        }
      } else if (two) {
        if (w.fraction < 0.3) put(w, 'air', 10)
        else shield(w, 0.08)
      } else {
        area(back, 1.8)
        back.forEach((x) => move(x))
      }
      break
    case 3:
      if (one) {
        hit(e, 1.1)
        if (!move(e)) put(e, 'strip', 40, 0.15)
        else if (en[1]) put(en[1], 'stun', 10)
      } else if (two) put(a, 'armor', 40, 0.35)
      else {
        front.forEach((x) => move(x))
        area(
          en.filter((x) => x.row === 1 || front.includes(x)),
          1.7,
        )
      }
      break
    case 4:
      if (one) {
        if (move(a)) hit(mage, 1.3)
      } else if (two) {
        b.steal(a, mage)
      } else {
        hit(charged, 2.8)
        put(charged, 'lock', 30)
      }
      break
    case 5:
      if (one) {
        put(e, 'packMark', 60)
        e.clear('pack')
      } else if (two)
        put(
          peak(team, (x) => -x.rate),
          'fast',
          50,
          0.35,
        )
      else team.forEach((x) => b.strike(x, find('packMark'), 0.8, false))
      break
    case 6:
      if (one) {
        if (!e.has('antidote')) put(e, 'poison', 41, Math.min(0.75, e.val('poison') + 0.25))
      } else if (two) {
        const x = r.find((x) => x.has('poison'))
        if (x) b.detox(x)
      } else {
        hit(e, 1.6 + 0.45 * (m.dose || 0))
        m.dose = 0
        team.forEach((x) => put(x, 'antidote', 50))
      }
      break
    case 7:
      if (one) put(w, 'trap', 60)
      else if (two) {
        move(e, 'front')
        hit(e, 1.2)
        put(e, 'root', 20)
      } else {
        area(front, 1.4)
        front.forEach((x) => put(x, 'root', 30))
      }
      break
    case 8:
      if (one) put(e, 'disarm', 20)
      else if (two) {
        if (move(a, a.row ? 'front' : 'back')) {
          hit(e, 1.3)
          put(a, 'pierce', 100, Math.min(0.3, a.val('pierce') + 0.1))
        }
      } else {
        hit(e, 1.55, 0.25)
        hit(e, 1.55, 0.25)
      }
      break
    case 9: {
      const x = weak(en)[0]
      if (one) put(x, 'bleed', 61, 0.25)
      else if (two) put(x, 'wound', 50, 0.5)
      else {
        hit(x, 2.3 + 0.25 * Math.floor(((x.effects.get('bleed')?.end ?? t) - t) / 10))
        x.clear('bleed')
        b.hits.push(() => {
          if (!x.hp) {
            const next = weak(en.filter((y) => y.hp > 0))[0]
            if (next) put(next, 'bleed', 61, 0.25)
          }
        })
      }
      break
    }
    case 10:
      if (one) {
        put(e, 'mirror', 70)
        m.line = e.slot % 2
      } else if (two) {
        const x = find('mirror')
        line(x, 1)
        if (x.has('mirror')) {
          if(relic)b.note(a,relic.name)
          line(x, relic?.value??0.6)
          put(x, 'slow', 30, 0.3)
          x.clear('mirror')
        }
      } else {
        const x = en.find((u) => u.slot % 2 === m.line) ?? e
        line(x, 1.1)
        line(x, 1.1)
      }
      break
    case 11:
      if (one) put(a, 'turret', 101)
      else if (two) {
        const v = a.effects.get('turret')
        if (v) v.end += 30
        shield(near, 0.14, 40)
      } else {
        if (!a.has('turret')) put(a, 'turret', 101)
        for (let i = 0; i < 4; i++) area(front, 0.55)
        put(a, 'pause', 21)
      }
      break
    case 12:
      if (one) delay(e, 20)
      else if (two) put(e, 'resonance', 70)
      else
        en.forEach((x) => {
          delay(x)
          hit(x, 1.2 + (x.has('resonance') ? 1.1 : 0))
          x.clear('resonance')
        })
      break
    case 13:
      if (one) b.team(a, true).forEach((x) => put(x, 'seen', 50))
      else if (two) row(1).forEach((x) => put(x, 'aim', 50, 0.3))
      else en.forEach((x) => put(x, 'exposed', 60, 0.3))
      break
    case 14:
      if (one) put(e, 'bomb', 80, Math.min(3, e.val('bomb') + 1))
      else if (two) {
        const x = find('bomb'),
          y = adjacent(en, x)[0] ?? x
        put(y, 'bomb', Math.max(1, (x.effects.get('bomb')?.end ?? t + 50) - t), Math.min(3, y.val('bomb') + 1))
      } else {
        const count = en.filter((x) => x.has('bomb')).length
        en.forEach((x) => {
          hit(x, 0.9 + 1.1 * x.val('bomb') * (1 + 0.15 * Math.min(2, count - 1)))
          x.clear('bomb')
        })
      }
      break
    case 15:
      if (one) shield(a, 0.2, 50, 'decoy')
      else if (two) {
        move(a)
        shield(a, 0.12, 40)
      } else row(1).forEach((x) => shield(x, (0.25 * a.max) / x.max, 60, 'decoy'))
      break
    case 16:
      if (one) en.slice(0, 2).forEach((x) => put(x, 'link', 60))
      else if (two) {
        hit(e, 0.9)
        put(e, 'blind', 40, 0.35)
      } else {
        area(en, 1.3)
        en.filter((x) => [...x.effects.values()].some((y) => y.bad)).forEach((x) => put(x, 'root', 30))
      }
      break
    case 17:
      if (one) put(e, 'strip', 60, 0.25)
      else if (two) shield(a, 0.25, 60, 'wall')
      else {
        const wall = a.has('#wall' + a.slot)
        area(front, wall ? 2.1 : 1.4)
        if (wall) front.forEach((x) => put(x, 'stun', 10))
        a.clear('#wall' + a.slot)
      }
      break
    case 18:
      if (one)
        put(
          peak(en, (x) => x.rate),
          'slow',
          40,
          0.35,
        )
      else
        for (const x of ult
          ? other
          : other.length
            ? [peak(other, (y) => Math.max(y.first, y.id === 30 ? 0 : y.second))]
            : []) {
          if (x.has('reset') || x.id === 41) continue
          const key = x.first >= x.second || x.id === 30 ? 'first' : 'second'
          x[key] = ult ? t + 1 : Math.max(t + 1, x[key] - 20)
          put(x, 'reset', 30)
        }
      break
    case 19:
      if (one) {
        if (m.typeSeen !== undefined && m.typeSeen !== high.mem.type) a.energy(15)
        m.typeSeen = high.mem.type ?? +high.ranged
      } else if (two) friends.forEach((x) => put(x, m.typeSeen ? 'rangeGuard' : 'closeGuard', 50))
      else {
        const key = ['power', 'armor', 'fast'].sort(
          (i, j) => Math.max(...en.map((x) => x.val(j))) - Math.max(...en.map((x) => x.val(i))),
        )[0]
        const v = Math.max(...en.map((x) => x.val(key)))
        friends.forEach((x) => put(x, v ? key : 'power', v ? 50 : 40, v || 0.15))
      }
      break
    case 20:
      if (one) heal(w, 1.3)
      else if (two) {
        if(relic&&(m.pot||0)<3*a.atk)b.note(a,relic.name)
        m.pot = Math.min(3 * a.atk, (m.pot || 0) + (relic?.value??0.9) * a.atk)
      }
      else {
        const count = r.filter((x) => x.fraction < 1).length
        r.forEach((x) => heal(x, 0.65 + (x.fraction < 1 ? (m.pot || 0) / a.atk / count : 0)))
        m.pot = 0
      }
      break
    case 21:
      if (one) {
        const x = r.find((u) => !u.row) ?? w
        move(x)
        put(x, 'moved', 50)
      } else if (two) heal(r.find((x) => x.has('moved')) ?? w, 1.5)
      else
        team.forEach((x) => {
          if (x.shields) heal(x, 1)
          shield(x, 0.12)
        })
      break
    case 22:
      if (one) put(w, 'plant', 101, 0.35)
      else if (two) {
        const x = r.find((x) => x.has('plant'))
        if (x) x.effects.get('plant')!.end += 40
      } else
        team.forEach((x) => {
          if (x.has('plant')) {
            heal(x, 1.8)
            b.clean(x)
            x.clear('plant')
          }
        })
      break
    case 23:
      if (one) put(w, 'hotHeal', 51, 0.35)
      else if (two) {
        const v = r
          .flatMap((x) => [x.effects.get('plant'), x.effects.get('hotHeal')])
          .filter((x) => !!x)
          .sort((x, y) => x.end - y.end)[0]
        if (v) v.end += 30
      } else
        team.forEach((x) => {
          heal(x, 0.75)
          for (const key of ['hotHeal', 'plant']) {
            const v = x.effects.get(key)
            if (v) {
              const ticks = Math.min(30, v.end - t - 1)
              const period = key === 'plant' && !x.has('bloom') ? 20 : 10
              const n = Math.floor((v.end - 1) / period) - Math.floor((v.end - 1 - ticks) / period)
              b.heal(v.from, x, n * v.v * v.from.atk, false)
              v.end -= ticks
            }
          }
        })
      break
    case 24:
      if (one) {
        shield(w, 0.18, 60, 'honey')
        put(w, 'honeyReady', 60)
      } else if (two) team.filter((x) => x.has('#honey' + a.slot)).forEach((x) => heal(x, 0.45))
      else
        team.forEach((x) => {
          if (x.has('#honey' + a.slot)) heal(x, 1.8)
          else if (t - x.mem.broken <= 60) put(x, 'armor', 50, 0.4)
          x.clear('#honey' + a.slot)
        })
      break
    case 25:
      if (one) {
        if (other.length) put(weak(other)[0], 'guard', 50, 0.3)
      } else if (two) {
        const x = r.find((x) => x.has('stun')) ?? w
        x.clear('stun')
        shield(x, 0.12, 40)
      } else {
        other.forEach((x) => put(x, 'guard', 50, 0.25))
        put(a, 'regen', 51)
      }
      break
    case 26:
      if (one) put(w, 'ward', 60)
      else if (two) {
        const x = r.find((x) => [...x.effects.values()].some((y) => y.bad)) ?? w
        b.clean(x)
        heal(x, 1.35)
      } else
        team.forEach((x) => {
          b.clean(x, 2)
          put(x, 'immune', 30)
        })
      break
    case 27:
      if (two) {
        move(e)
        hit(e, 1.05)
      } else {
        const pool = r.filter((x) => x.fraction < 1)
        if (!pool.length) pool.push(w)
        for (let i = 0; i < (one ? 2 : 5); i++)
          heal(pool[i % pool.length], (one ? 0.95 : 0.9) * (1 + 0.2 * i) * (i && pool.length === 1 ? 0.5 : 1))
      }
      break
    case 28:
      if (other.length) {
        if (one) peak(other, (x) => -x.e).energy(15)
        else if (two)
          heal(
            peak(other, (x) => x.e),
            1.15,
          )
        else {
          other.forEach((x) => {
            x.energy((40 + 10 * (m.light || 0)) / other.length)
            put(x, 'gain', 50, 0.2)
          })
          m.light = 0
        }
      }
      break
    case 29:
      if (one) {
        w.clear('bleed')
        heal(w, 1.05)
      } else if (two)
        heal(
          peak(team, (x) => losses(x, 40)),
          1.4,
        )
      else r.slice(0, 3).forEach((x) => b.heal(a, x, Math.min(0.3 * x.max, 0.55 * losses(x, 50))))
      break
    case 30:
      if (ult) sleep(40, true)
      else {
        sleep(30)
        if(relic)b.note(a,relic.name)
        shield(a, relic?.value??0.2, 30)
      }
      break
    case 31:
      if (ult) team.forEach((x) => put(x, 'bounce', 40))
      else put(one ? a : near, 'wind', one ? 40 : 30)
      break
    case 32:
      if (one) shield(a, 0.17)
      else if (two) put(w, 'cover', 50, 0.22)
      else {
        const hurt = (i: number) => row(i).reduce((s, x) => s + 1 - x.fraction, 0)
        row(hurt(1) > hurt(0) ? 1 : w.row === 1 && !row(0).length ? 1 : 0).forEach((x) => shield(x, 0.14, 60))
      }
      break
    case 33:
      if (one) put(a, 'hide', 30)
      else if (two) hit(en.find((x) => x.slot === near.mem.who) ?? e, 1.55)
      else {
        const xs = en.filter((x) => t - x.mem['hit' + a.row] <= 50)
        area(xs.length ? xs : [e], 1.6)
      }
      break
    case 34:
      if (one) front.forEach((x) => put(x, 'slow', 40, 0.25))
      else if (two) {
        move(e)
        hit(e, 1)
      } else
        en.forEach((x) => {
          b.afterPlans(() => x.clear('front', 'back'))
          put(x, 'puddle', 51, 0.25)
          put(x, 'slow', 50, 0.2)
        })
      break
    case 35:
      if (one) put(e, 'knot', 80, Math.min(2, e.val('knot') + 1))
      else if (two) move(find('knot'))
      else
        en.forEach((x) => {
          hit(x, 1.05 + 1.3 * x.val('knot') * (x.mem.tight ? 1.5 : 1))
          x.clear('knot')
          x.mem.tight = 0
        })
      break
    case 36:
      if (one) en.slice(0, 2).forEach((x) => put(x, 'taunt', 20))
      else if (two) shield(a, 0.22)
      else
        team.forEach((x) => {
          shield(x, 0.12)
          put(x, 'reflect', 50)
        })
      break
    case 37:
      if (one) {
        const key = ['fast', 'armor', 'power'].find((z) => high.has(z))
        if (key) {
          m.stolen = high.val(key)
          m.key = ['fast', 'armor', 'power'].indexOf(key)
          put(a, key, high.effects.get(key)!.end - t, m.stolen)
          high.clear(key)
        } else put(a, 'dodge', 40, 0.35)
      } else if (two && m.stolen) {
        put(w, ['fast', 'armor', 'power'][m.key], 40, m.stolen)
        m.stolen = 0
      } else if (ult)
        for (const x of [...en, ...team])
          for (const key of ['power', 'armor', 'fast']) {
            const v = x.effects.get(key)
            if (v) v.end += x.side === a.side ? 20 : -30
          }
      break
    case 38:
      if (one) {
        const x = en.find((x) => x.has('back')) ?? e
        put(x, 'root', x.has('back') ? 30 : 20)
        m.catch = x.slot
        put(a, 'cover', x.has('back') ? 30 : 20, 0.25)
      } else if (two) put(en.find((x) => x.slot === m.catch) ?? e, 'taunt', 30)
      else
        en.slice(0, 3).forEach((x) => {
          move(x, 'front')
          hit(x, 1.45)
          put(x, 'barrier', 40)
        })
      break
    case 39:
      if (one && other.length)
        put(
          peak(other, (x) => x.atk),
          'partner',
          60,
        )
      else if (two) shield(team.find((x) => x.has('partner')) ?? near, 0.18)
      else other.forEach((x) => put(x, 'partner', 60))
      break
    case 40: {
      const x = peak(en, (x) => x.max),
        xs = adjacent(en, x).slice(0, 2)
      if(relic&&ult)b.note(a,relic.name)
      if (two) xs.forEach((y) => move(y, x.row ? 'back' : 'front'))
      else
        for (const y of one ? [x] : [x, ...xs]) {
          put(y, 'stun', one ? 10 : (relic?.value??15))
          hit(y, one ? 0.9 : 1.6)
          put(y, 'strip', 50, 0.2)
          if (ult) put(y, 'orbit', 30)
        }
      break
    }
    case 41:
      if (one) {
        m.record = t
        b.note(a, 'запись')
      } else {
        for (let i = 0; i < (ult ? 2 : 1); i++) {
          const copy = a.copies[i]
          if (copy && copyable.includes(copy.id) && b.targets(a).length) {
            b.note(a, 'эхо ' + catalog[copy.id][0])
            cast(b, a, copy.k, b.targets(a), copy.id, ult ? 0.8 : 0.65)
            shield(a, 0.1, 40)
          } else if (ult) heal(w, 0.9)
        }
      }
      break
    case 42:
      if (one) shield(w, (0.15 * a.max) / w.max, 60, 'buoy')
      else if (two) put(team.find((x) => x.has('#buoy' + a.slot)) ?? w, 'wind', 40)
      else
        put(
          a,
          'harbor',
          50,
          team.reduce((s, x) => s + x.max * 0.08, 0),
        )
      break
    case 43:
      if (ult) {
        if (a.has('burning')) {
          const p = 0.15 + 0.03 * Math.min(3, en.filter((x) => x.has('fire')).length)
          row(0).forEach((x) => shield(x, p))
          a.clear('burning')
        } else {
          let sum = 0
          for (const x of friends) for (let i = t - 40; i < t; i++) sum += x.mem['shield' + i] || 0
          front.forEach((x) => put(x, 'fire', 41, 0.35 + Math.min(0.25, sum / a.atk / 4)))
          put(a, 'burning', 60)
        }
        m.heat = 0
      } else {
        if (one) {
          line(e, 1.2)
          m.heat = (m.heat || 0) + 2
        } else if (m.heat) {
          m.heat--
          put(a, 'armor', 40, 0.35)
        }
        if (m.heat >= 3) {
          m.heat = 0
          put(a, 'burning', 60)
        }
      }
      break
    case 44:
      if (one) put(w, 'feather', 70)
      else if (two) heal(team.find((x) => x.has('feather')) ?? w, 1.55)
      else {
        const dead = b.units
          .filter((x) => x.side === a.side && x.dead && !x.mem.revived)
          .sort((x, y) => x.mem.fall - y.mem.fall)[0]
        if (dead && !m.revive) {
          m.revive = 1
          dead.dead = false
          dead.mem.revived = 1
          dead.hp = 0.3 * dead.max
          dead.e = 0
          b.note(a, 'возвращает ' + dead.name)
        } else team.forEach((x) => shield(x, 0.12))
      }
      break
    case 45:
      for (const x of ult ? en : [e]) {
        if (ult) {
          hit(x, 1.55)
          const ice = x.effects.get('ice')
          if (ice && x.has('stun')) {
            for (const key of ['ice', 'stun', 'resist']) {
              const effect = x.effects.get(key)
              if (effect) effect.end += 10
            }
          } else put(x, 'slow', 40, 0.35)
          continue
        }
        if (two && x.has('ice')) hit(x, 2)
        else {
          if (two) hit(x, 0.9)
          const n = x.val('cold') + (one ? 2 : 1)
          if (n >= 3) {
            b.debuff(() => {
              put(x, 'stun', 20)
              if (x.src('stun') === a) put(x, 'ice', 20)
            })
            x.clear('cold')
          } else put(x, 'cold', 60, n)
        }
      }
      break
    case 46: {
      const keys = ['strip', 'slow', 'weak', 'blind']
      if (one) {
        for (const x of r) {
          const i = keys.findIndex((z) => x.has(z))
          if (i >= 0) {
            m.index = i
            m.size = x.val(keys[i])
            m.until = t + 60
            x.clear(keys[i])
            m['kind' + i] = 1
            put(a, 'armor', 900, 0.06 * keys.filter((_, j) => m['kind' + j]).length)
            break
          }
        }
      } else if (two) {
        if (m.until > t) {
          put(e, keys[m.index], 30, m.size)
          m.until = 0
        } else hit(e, 1.2)
      } else {
        let found = false
        team.forEach((x) =>
          keys.forEach((key, i) => {
            if (x.has(key)) {
              found = true
              put(x, ['armor', 'fast', 'power', 'aim'][i], 40, Math.min(0.3, x.val(key)))
              x.clear(key)
            }
          }),
        )
        if (!found) team.forEach((x) => put(x, 'invert', 40))
      }
      break
    }
    case 47:
      if (one) put(e, 'hot', 60)
      else if (two) row(0).forEach((x) => put(x, 'armor', 40, 0.3))
      else {
        const guards = row(0)
        b.debuff(() => {
          let sum = 0
          for (const x of en) {
            const old = x.armor
            put(x, 'melt', 60, 0.25)
            sum += Math.max(0, old - x.armor)
          }
          guards.forEach((x) => put(x, 'armor', 60, Math.min(0.5, sum / guards.length / x.def)))
        })
      }
      break
    case 48:
      if (one)
        en.slice(0, 2).forEach((x) => {
          hit(x, 0.75)
          put(x, 'charge', 70)
        })
      else
        (ult ? en : en.filter((x) => x.has('charge'))).forEach((x) => {
          if (ult) hit(x, 1.45)
          put(x, 'arc', 50, ult ? 0.15 : 0.35)
        })
      break
    case 49:
      if (one) {
        put(w, 'sand', 70)
        m.hp = w.hp
      } else if (two) {
        const x = r.find((x) => x.has('sand'))
        if (x && m.hp > x.hp) {
          b.heal(a, x, 0.65 * (m.hp - x.hp))
          put(en.find((y) => y.slot === x.mem.who) ?? e, 'slow', 30, 0.3)
        }
      } else
        team.forEach((x) => b.heal(a, x, Math.max(0, Math.min(0.35 * x.max, (x.history[t - 40] ?? x.max) - x.hp))))
      break
    case 50:
      if (one) put(w, 'block', 40)
      else if (two) {
        hit(e, 1.1)
        delay(e)
      } else {
        row(0).forEach((x) => shield(x, 0.15))
        put(e, 'stun', 10)
      }
      break
    case 51:
      if (one)
        put(
          peak(en, (x) => x.rate),
          'prey',
          50,
        )
      else {
        const x = find('prey')
        hit(x, two ? 1.35 : 2.2)
        if (ult) {
          move(x, 'front')
          put(x, 'root', 30)
        }
      }
      break
    case 52:
      if (one)
        back.forEach((x) => {
          put(x, 'net', 40)
          put(x, 'slow', 40, 0.2)
        })
      else if (two)
        en.forEach((x) => {
          if (x.has('net')) {
            x.effects.get('net')!.end += 10
            put(x, 'slow', 20, 0.2)
          }
        })
      else
        back.slice(0, 2).forEach((x) => {
          put(x, 'root', 20)
          hit(x, 1.35)
        })
      break
    case 53:
      if (one) hit(e, 1.45)
      else if (two) {
        move(a)
        put(a, 'aim', 40, 0.2)
      } else {
        hit(e, 0.7)
        hit(e, 0.7)
        hit(e, 0.7, 0.4)
      }
      break
    case 54:
      if (one) hit(e, 1.3)
      else if (two) move(e)
      else {
        hit(e, 1.9)
        put(e, 'stun', 7)
      }
      break
    case 55: {
      const x = peak(en, (y) => y.armor)
      if (one) {
        move(x, 'front')
        put(a, 'armor', 40, (0.2 * x.armor) / a.def)
      } else if (two) put(x, 'strip', 40, 0.2)
      else
        en.sort((x, y) => y.armor - x.armor)
          .slice(0, 2)
          .forEach((y) => {
            hit(y, en.length > 1 ? 1.7 : 1.5)
            if (en.length > 1) put(y, 'stun', 10)
          })
      break
    }
    case 56:
      if (two) {
        area(en.slice(0, 2), m.boost ? 1.8 : 1.2)
        m.boost = 0
      } else {
        front.forEach((x) => {
          x.basic -= x.rate * (one ? 1 : 1.5)
          if (ult) hit(x, 1.35)
        })
        m.boost = 1
      }
      break
    case 57: {
      const x = find('specimen')
      if (one)
        put(
          peak(en, (u) => u.max),
          'specimen',
          60,
        )
      else if (two) {
        hit(x, 0.65)
        hit(x, 0.65)
      } else {
        hit(x, 2.2)
        put(x, 'specimen', 40)
      }
      break
    }
    case 58:
      if (one) {
        const x = peak(team, (x) => -x.rate)
        x.basic += 0.4
        if ((m.flash = (m.flash || 0) + 1) % 3 === 0) x.energy(6)
      } else if (two) put(e, 'seen', 50)
      else row(1).forEach((x) => put(x, 'fast', 40, 0.15))
      break
    case 59:
      if (one) put(a, 'line', 60)
      else if (two) {
        move(e)
        hit(e, 0.95)
      } else {
        put(a, 'barrier', 20)
        hit(e, 1.35)
      }
      break
    case 60:
      if (one) heal(w, 1.55)
      else if (two) {
        b.clean(w)
        heal(w, 0.6)
      } else {
        r.slice(0, 2).forEach((x) => heal(x, 1.1))
        heal(w, 0.5)
      }
      break
    case 61:
      if (two) put(w, 'free', 40)
      else
        r.slice(0, one ? 1 : 2).forEach((x) => {
          const held = x.has('root')
          if (held) {
            x.clear('root')
            put(x, 'fast', 30, 0.2)
          }
          heal(x, one ? 0.95 : held ? 1.6 : 1)
        })
      break
    case 62:
      if (ult) {
        team.forEach((x) => {
          if (x.has('comb')) heal(x, 0.9)
          x.clear('comb')
        })
        row(0).forEach((x) => put(x, 'comb', 60))
      } else put(one ? w : near, 'comb', 60)
      break
    case 63:
      if (two) put(w, 'hotHeal', 31, 0.3)
      else {
        const x = r.find((x) => x.has('poison'))
        if (x) {
          b.detox(x)
          heal(x, 0.45)
        }
        r.slice(0, one ? 1 : 2).forEach((x) => heal(x, one ? 0.9 : 0.85))
      }
      break
    case 64:
      heal(w, one ? 1.1 : two ? 0.75 : 1.75)
      if (!one) shield(w, ult ? 0.07 : 0.05, 40)
      break
    case 65:
      if (one) {
        sleep(40)
        shield(a, 0.18, 40)
      } else if (two) put(e, 'taunt', 20)
      else {
        const x = en.find((x) => x.slot === m.who) ?? e
        move(x, 'front')
        b.strike(a, x, 2 * scale, true, 0, true)
      }
      break
    case 66:
      if (one) put(mage, 'mute', 20)
      else if (two) row(1).forEach((x) => shield(x, 0.12, 40))
      else {
        delay(mage)
        en.filter((x) => x.row === mage.row).forEach((x) => put(x, 'weak', 40, 0.15))
      }
      break
    case 67:
      if (one) put(a, 'dodge', 30, 0.3)
      else if (two) put(en.find((x) => x.role === 'стрелок') ?? e, 'blind', 40, 0.3)
      else {
        area(back, 1.45)
        put(a, 'avoidBasic', 10)
      }
      break
    case 68:
      if (one) put(e, 'root', 20)
      else if (two) shield(a, 0.15, 40)
      else {
        hit(e, 1.4)
        put(e, 'root', 20)
      }
      break
    case 69:
      if (one) heal(near, 0.9)
      else if (two) put(a, 'pillow', 60, 0.4)
      else {
        shield(w, 0.12)
        heal(w, 0.6)
      }
      break
    case 70:
      if (ult)
        front.forEach((x) => {
          hit(x, 1.7)
          put(x, 'stun', 12)
        })
      else if (one) shield(a, 0.18)
      else put(high, 'taunt', 25)
      break
    case 71:
      if (!one || move(a)) hit(a.has('root') || a.has('taunt') ? e : far, ult ? 2.6 : 1.35)
      break
    case 72:
      if (one) put(far, 'mute', 25)
      else if (two) put(e, 'stun', 15)
      else {
        area(en, 1.2)
        en.forEach((x) => put(x, 'slow', 35, 0.3))
      }
      break
    case 73:
      if (ult) team.forEach((x) => heal(x, 1.6))
      else if (one) heal(w, 1.6)
      else shield(w, 0.15)
      break
    case 74:
      if (one) area(front, 1.5)
      else if (two) {
        hit(far, 1.8)
        put(far, 'stun', 15)
      } else area(en, 1.55)
      break
  }
}
