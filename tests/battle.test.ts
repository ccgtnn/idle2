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
import { castIds, pool } from '../src/core/cast'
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
test('numeric replay IDs match the permanent hero keys and enemy order', () => {
  expect(catalog.map(([name]) => name)).toEqual([
    ...castIds.map(id => pool[id].name),
    'Панцирник', 'Скакун', 'Споровик', 'Ремонтник', 'Страж шлюза',
  ])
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

test('06.4 rejects obsolete replays and handles solo skills without a free ultimate', () => {
  const f = duel([25])
  expect(() => simulate({ ...setup(), version: '06.3' })).toThrow()
  cast(f, f.units[0], 1, [f.units[1]])
  expect(f.units[0].has('regen')).toBe(false)
})
test('taunt redirects a diving enemy away from the rear', () => {
  const f = duel([38, 3, 9], [71])
  const [lota, , rear, enemy] = f.units
  f.put(enemy, enemy, 'back', 40)
  f.put(lota, enemy, 'taunt', 30)
  cast(f, enemy, 0, f.targets(enemy))
  cast(f, enemy, 3, f.targets(enemy))
  f.settle()
  expect(rear.hp).toBe(rear.max)
  expect(lota.hp).toBeLessThan(lota.max)
})
test('White Night extends freeze, slows the rest and respects boss immunity', () => {
  const f = duel([45], [70, 71, 74])
  const [caster, ice, free, boss] = f.units
  cast(f, caster, 1, [ice])
  cast(f, caster, 2, [ice])
  cast(f, caster, 1, [boss])
  cast(f, caster, 2, [boss])
  cast(f, caster, 3, [ice, free, boss])
  expect(ice.effects.get('stun')?.end).toBe(30)
  expect(free.val('slow')).toBe(0.35)
  expect(boss.has('ice') || boss.has('stun')).toBe(false)
})
test('the six SSR presets each have a winning and losing matchup', () => {
  for (const a of presets.slice(0, 6)) {
    const results = new Set(
      presets
        .slice(0, 6)
        .filter((b) => b !== a)
        .map((b) => simulate({ ...setup(), teams: [example(a), example(b)] }).winner),
    )
    expect([...results], a.join(',')).toEqual(expect.arrayContaining(['A', 'B']))
  }
})
test('Iva awards energy from immunity once per window, mixed team clears the tutorial', () => {
  const f = duel([26, 0], [72])
  const [iva, vesta, enemy] = f.units
  cast(f, iva, 3, [enemy])
  f.put(enemy, vesta, 'stun', 15)
  f.put(enemy, vesta, 'mute', 15)
  expect(vesta.has('stun') || vesta.has('mute')).toBe(false)
  expect(vesta.e).toBe(12)
  expect(simulate(setup(6, 13)).winner).toBe('A')
})

function expectExchange(p: ReturnType<typeof setup>) {
  const [a, b] = p.teams
  const left = simulate(p)
  const right = simulate({ ...p, teams: [b, a], seed: (p.seed ^ 0x80000000) >>> 0 })
  const invert = { A: 'B', B: 'A', draw: 'draw' }
  expect(left.winner).toBe(invert[right.winner])
  expect(left.ticks).toBe(right.ticks)
  for (const unit of left.stats) {
    const other = right.stats.find((u) => u.side !== unit.side && u.slot === unit.slot)!
    expect(other.id).toBe(unit.id)
    for (const key of ['hp', 'damage', 'healing', 'absorb', 'control', 'firstUlt', 'ults'] as const)
      expect(other[key]).toBeCloseTo(unit[key], 6)
  }
}
test('mirrors exchange the actual outcomes of all eight presets and 70 solo heroes', () => {
  for (let i = 0; i < 8; i++) expectExchange(setup(i, i))
  for (let i = 0; i < 70; i++) expectExchange({ ...setup(), teams: [example([i]), example([i])] })
}, 30000)
test('different formations exchange sides, including traps, dive, decoy and shields', () => {
  for (const [i, j] of [[0, 1], [1, 4], [1, 5], [6, 14], [6, 15]]) expectExchange(setup(i, j))
  expectExchange({ ...setup(), seed: 2815256511, teams: [example([41, 59, 15, 64, 11]), example([32, 63, 59, 11, 45])] })
  expectExchange({ ...setup(), seed: 1687160707, teams: [example([54, 60, 38, 51, 15]), example([34, 23, 46, 41, 27])] })
})
test('simultaneous casts see the original front and cannot steal newly received energy', () => {
  const f = duel([4, 2, 12, 16, 34], [4, 2, 12, 16, 34])
  while (f.t < 60) f.step()
  for (const u of f.units) expect(u.has('slow')).toBe(u.slot < 2)
  const g = duel([4], [4])
  const [a, b] = g.units
  a.e = 5
  b.e = 17
  a.second = b.second = 1
  g.step()
  expect([a.e, b.e]).toEqual([17, 5])
})
test('new resonance starts after selection and delays do not cancel a simultaneous cast', () => {
  const f = duel([12], [12])
  for (const u of f.units) u.first = 1
  f.step()
  for (const u of f.units) {
    expect(u.first).toBe(81)
    u.second = 2
  }
  f.step()
  for (const u of f.units) {
    expect(u.has('resonance')).toBe(true)
    expect(u.hp).toBe(u.max)
  }
})
test('training steps load per-slot levels without changing saved lineups', () => {
  const team = setup(6, 17).teams[1]
  expect(team.map((x) => x?.level)).toEqual([29, 29, 29, 28, 28])
  team[0]!.level = 1
  expect(setup(6, 17).teams[1][0]?.level).toBe(29)
  expect(setup(6, 8).teams[1].every((x) => x?.level === 35)).toBe(true)
})

test('collection and battle agree at recruitment and after growth for all 70 heroes', async () => {
  const { ids, stats, start, stages, maxStars } = await import('../src/modules/heroes')
  const { pool } = await import('../src/core/cast')
  expect(ids).toHaveLength(70)
  ids.forEach((key, id) => {
    for (const p of [start(), stages(key, maxStars(key)).at(-1)!]) {
      const u = new Fight({ ...setup(), teams: [example([id], p.level, p.stars), example([70])] }).units[0]
      expect(u.name).toBe(pool[key].name)
      expect(stats(key, p), key).toEqual([u.max, u.atk, u.def, u.speed])
    }
  })
})
test('late pressure ramps from 60 to 80 seconds and reduces healing on both sides', () => {
  const f = duel([1], [1])
  for (const [tick, amount] of [[600, 100], [700, 50], [800, 0], [899, 0]]) {
    f.t = tick
    for (const u of f.units) {
      u.hp = 100
      f.heal(u, u, 100)
      f.heals.splice(0).forEach(run => run())
      expect(u.hp).toBe(100 + amount)
    }
  }
})
test('sleep versus defense can finish in either orientation', () => {
  for (const seed of [42, 73, 3002]) {
    const teams = [example(presets[2]), example(presets[11], 28)]
    for (const [a,b] of [teams, [...teams].reverse()]) {
      const result = simulate({ ...setup(), teams: [a,b], seed })
      expect(result.ticks).toBeGreaterThan(600)
      expect(result.winner).not.toBe('draw')
    }
  }
})

test('late strikes scale once and stop increasing at 80 seconds', () => {
  function hit(tick: number) {
    const f = duel([1])
    f.t = tick
    const [a, target] = f.units
    f.strike(a, target, 100 / (a.power * f.factor(a, target)), false)
    f.hits.splice(0).forEach(run => run())
    return target.max - target.hp
  }
  const base = hit(600)
  expect(base).toBe(100)
  expect(hit(700)).toBeCloseTo(2 * base)
  expect(hit(800)).toBeCloseTo(3 * base)
  expect(hit(900)).toBeCloseTo(3 * base)
})

test('one step of visual cues leaves combat, log and replay unchanged', () => {
  const seen = new Set<string>()
  for (const input of [setup(), setup(2,11), setup(6,9)]) {
    const expected = simulate(input,true)
    const viewer = new Fight(input,true)
    viewer.cues = []
    while (viewer.outcome === 'playing') {
      viewer.step()
      for (const cue of viewer.cues) {
        seen.add(cue.kind)
        if (cue.from.side === cue.to.side && cue.kind === 'ultimate') expect(cue.to).toBe(cue.from)
      }
    }
    expect(viewer.t).toBe(expected.ticks)
    expect(viewer.outcome).toBe(expected.winner)
    expect(viewer.log).toEqual(expected.log)
    expect(viewer.units.map(u=>({...u.stats,side:u.side,slot:u.slot,id:u.id,hp:u.hp}))).toEqual(expected.stats)
  }
  expect(seen).toEqual(new Set(['hit','heal','block','ultimate']))
  expect(new Fight(setup()).cues).toBeUndefined()
})

test('arena shows actual displacement, source changes and expiry without moving the back line', async () => {
  const { displacement } = await import('../src/modules/battle/movement')
  const f = new Fight(setup())
  const [tank, jumper, , , rear] = f.units.filter(u=>u.side===1)
  const until = (t:number) => { while (f.t<t && f.outcome==='playing') f.step() }
  until(60)
  expect(displacement(tank,f.t)).toMatchObject({kind:'forced',label:'Рута → Панцирник',seconds:4,arrow:'↑'})
  expect(displacement(jumper,f.t)).toMatchObject({kind:'dash',label:'Скакун',seconds:4})
  expect(displacement(rear,f.t)).toBeUndefined()
  until(89)
  expect(displacement(tank,f.t)?.seconds).toBe(2)
  until(90)
  expect(displacement(tank,f.t)).toMatchObject({label:'Кора → Панцирник',seconds:4})
  expect(displacement(jumper,f.t)).toMatchObject({kind:'forced',label:'Джуна → Скакун'})
  until(160)
  expect(displacement(jumper,f.t)).toBeUndefined()
  expect(displacement(tank,f.t)).toBeUndefined()
})
