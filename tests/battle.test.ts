import { test, expect } from 'vitest'
import {
  Fight,
  simulate,
  setup,
  series,
  advance,
  march,
  example,
  version,
  start,
  presets,
  catalog,
} from '../src/modules/battle'
import { cast } from '../src/modules/battle/skills'
import { kits } from '../src/modules/heroes/kits'
const duel = (a: number[], b = [70]) => new Fight({ ...setup(), teams: [example(a), example(b)] }, true)
test('valid slots and growth', () => {
  expect(() => duel([])).toThrow()
  expect(() => duel([1, 1])).toThrow()
  expect(() => duel([1, 2, 3, 4, 5, 6])).toThrow()
  expect(() => simulate({ ...setup(), version: 'wrong' })).toThrow()
  expect(() => simulate({ ...setup(), teams: [example([53], 66, 3), example([70])] })).toThrow()
  const x = simulate({ ...setup(), teams: [[null, ...example([1], 1500, 11)], example([74], 1500, 11)] })
  expect(x.stats[0].slot).toBe(1)
  expect(x.ticks).toBeLessThanOrEqual(900)
})
test('seed and replay at variable playback speeds, manual wait and command', () => {
  const p = { ...setup(2, 11), manual: true }
  const f = new Fight(p, true)
  while (f.t < 145) f.step()
  const ready = f.team(f.units[0]).find((x) => x.e >= 100)!
  expect(ready).toBeDefined()
  f.input.commands.push({ slot: ready.slot, tick: 146 })
  while (f.outcome === 'playing') for (let i = 0; i < 8; i++) f.step()
  const replay = simulate(JSON.parse(JSON.stringify(f.input)), true)
  expect(replay.log).toEqual(f.log)
  expect(replay.stats.find((x) => !x.side && x.slot === ready.slot)?.firstUlt).toBe(146)
  expect(series(p, 2)).toEqual(series(p, 2))
})
test('all album identities and actual actions in 5v5, no invalid totals', () => {
  expect(
    catalog
      .slice(0, 70)
      .map((x) => x[0])
      .sort(),
  ).toEqual(Object.keys(kits).sort())
  for (let i = 0; i < 70; i++) {
    const f = duel([i, ...presets[0].filter((x) => x !== i).slice(0, 4)], presets[8])
    const a = f.units[0]
    for (const k of [1, 2, 3]) {
      cast(f, a, k, f.targets(a))
      f.settle()
    }
    for (let t = 0; t < 150; t++) f.step()
    for (const u of f.units)
      expect([u.hp, u.shields, u.e, ...Object.values(u.stats)].every((x) => Number.isFinite(x) && x >= 0)).toBe(
        true,
      )
  }
})
test('Lota uses the previous target even on expiry', () => {
  const f = duel([38], [70, 71]),
    [a, e, x] = f.units
  f.put(x, x, 'back', 70)
  while (f.t < 90) f.step()
  expect(x.has('root')).toBe(false)
  expect(x.src('taunt')).toBe(a)
})
test('Petra shield, reflected damage does not wake through a shield, single timed wake', () => {
  const f = duel([30, 36]),
    [a, p, e] = f.units
  cast(f, a, 1, [e])
  cast(f, p, 3, [e])
  const shield = a.shields
  f.damage(e, a, 100, true)
  f.settle()
  expect(a.shields).toBe(shield - 100)
  expect(a.has('sleep')).toBe(true)
  expect(p.stats.damage).toBe(30)
  while (f.t < 31) f.step()
  expect(f.log.filter((x) => x.includes('пробуждение'))).toHaveLength(1)
  expect(a.stats.damage).toBeGreaterThan(0)
  expect(a.second).toBe(90)
})
test('early wake, transfer only once, no reactive recursion', () => {
  const f = duel([30, 25], [36]),
    [a, g, e] = f.units
  cast(f, a, 1, [e])
  f.put(g, a, 'guard', 50, 0.3)
  f.put(a, g, 'guard', 50, 0.3)
  f.damage(e, a, 4000, true)
  f.damage(e, a, 100, true)
  f.settle()
  expect(f.log.filter((x) => x.includes('пробуждение'))).toHaveLength(1)
  expect(g.max - g.hp).toBe(1235)
})
test('echo cannot record echo, resets or an ultimate, picks living targets', () => {
  const f = duel([41, 18, 10], [70, 70]),
    [a, l, m, x, y] = f.units
  f.t = 60
  cast(f, a, 1, [x])
  cast(f, l, 2, [x])
  cast(f, m, 2, [x])
  cast(f, m, 3, [x])
  f.settle()
  expect(a.copies).toEqual([{ id: 10, k: 2 }])
  x.dead = true
  const prev = y.hp
  cast(f, a, 3, [y])
  f.settle()
  expect(y.hp).toBeLessThan(prev)
  expect(a.copies).toHaveLength(1)
})
test('orbital expansion never repeats the main hit', () => {
  const f = duel([40, 10], [70, 70, 70]),
    [a, m, x, y, z] = f.units
  cast(f, a, 3, [x, y, z])
  f.settle()
  const before = [x.hp, y.hp, z.hp]
  cast(f, m, 3, [x, y, z])
  f.settle()
  const hits = [x, y, z].map((u, i) => before[i] - u.hp)
  expect(hits[1] / hits[0]).toBeCloseTo(0.5, 1)
  expect(hits[2] / hits[0]).toBeCloseTo(1, 0)
})
test('simultaneous defeat, one rescue before death, revive once', () => {
  const draw = duel([1], [1])
  for (const u of draw.units) draw.damage(draw.targets(u)[0], u, 1e8, true)
  draw.settle()
  expect(draw.outcome).toBe('draw')
  const f = duel([21, 0, 44]),
    [n, a, o, e] = f.units
  const kill = () => {
    f.damage(e, a, 1e8, true)
    f.settle()
  }
  kill()
  expect(a.hp).toBe(1)
  kill()
  expect(a.dead).toBe(true)
  cast(f, o, 3, [e])
  expect(a.hp).toBeCloseTo(0.3 * a.max)
  expect(a.e).toBe(0)
  kill()
  cast(f, o, 3, [e])
  expect(a.dead).toBe(true)
})
test('six groups, resume after loss, no double clear or reused identities', () => {
  const teams = presets.slice(0, 6).map((ids) => example(ids))
  const route = [
    { id: '1', seed: 1, enemies: teams.map(() => example([70], 1)) },
    { id: '2', seed: 2, enemies: [example([70], 1), example([74], 300, 10)] },
  ]
  const a = march(route, teams)
  expect(a.status).toBe('blocked')
  expect(a.save.stage).toBe(1)
  expect(Object.keys(a.save.locked)).toEqual(['0'])
  expect(advance(route, teams, JSON.parse(JSON.stringify(a.save)))).toEqual(a)
  expect(() => advance(route, [teams[0], teams[0]], a.save)).toThrow()
  expect(march(route, [teams[0], example(presets[1], 1500, 11)], a.save).status).toBe('done')
  expect(start().stage).toBe(0)
})
