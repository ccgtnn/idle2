import { Unit, weak, peak, adjacent } from '../model'
import type { Combat as Fight } from '../combat'

export function context(b: Fight, a: Unit, k: number, en: Unit[], id: number, scale: number) {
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
  const { put, hit } = actions(b, a, scale)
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
  const one = k === 1,
    two = k === 2,
    ult = k === 3
  const relic=id===a.id&&scale===1?a.relic:undefined
  return {
    b, a, scale, t, m, team, other, r, w, near, e, far, en, front, back, friends,
    high, charged, mage, put, hit, heal, shield, area, row, delay, move, ally, find, line, losses, sleep,
    one, two, ult, relic,
  }
}

type Echo = (b: Fight, a: Unit, copy: Unit['copies'][number] | undefined, scale: number) => boolean
export type Ability = (ctx: ReturnType<typeof context>, echo: Echo) => void

export function actions(b: Fight, a: Unit, scale: number) {
  const put = (u: Unit, key: string, d: number, v = 1) => b.put(a, u, key, Math.max(1, Math.round(d * scale)), v)
  const hit = (u: Unit, v: number, p = 0) => b.strike(a, u, v * scale, true, p)
  return { put, hit }
}
