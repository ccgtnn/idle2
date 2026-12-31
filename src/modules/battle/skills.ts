import { hunters } from './abilities/hunters'
import { researchers } from './abilities/researchers'
import { healers } from './abilities/healers'
import { sleepers } from './abilities/sleepers'
import { awakened } from './abilities/awakened'
import { allies } from './abilities/allies'
import { enemies } from './abilities/enemies'
import { actions, context, type Ability } from './abilities/context'
import { castIds, type Hero } from '../../core/cast'
import { Unit, weak, catalog } from './model'
import type { Combat as Fight } from './combat'
export function pulse(b: Fight, a: Unit) {
  const t = b.t,
    target = t % 10 === 0 && a.has('turret') ? b.targets(a)[0] : undefined,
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

const heroes = {
  ...hunters, ...researchers, ...healers, ...sleepers, ...awakened, ...allies,
} satisfies Record<Hero, Ability>
// Replay IDs follow the permanent draw order, then the five enemy slots.
// Build this table once so casting never scans hero keys.
const abilities: Ability[] = [
  ...castIds.map(key => heroes[key]),
  enemies.shell, enemies.runner, enemies.spores, enemies.repair, enemies.gatekeeper,
]

function echo(b: Fight, a: Unit, copy: Unit['copies'][number] | undefined, scale: number) {
  if (!copy || !copyable.includes(copy.id)) return false
  const targets = b.targets(a)
  if (!targets.length) return false
  b.note(a, 'эхо ' + catalog[copy.id][0])
  cast(b, a, copy.k, targets, copy.id, scale)
  return true
}

export function cast(b: Fight, a: Unit, k: number, en: Unit[], id = a.id, scale = 1) {
  if (k === 0) {
    const m = a.mem, t = b.t, e = en[0], far = en.at(-1)!
    const { put, hit } = actions(b, a, scale)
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
  const ctx = context(b, a, k, en, id, scale)
  const { ally, other, t, put } = ctx
  if (scale === 1) {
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
  abilities[id](ctx, echo)
}
