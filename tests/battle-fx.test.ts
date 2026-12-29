import { expect, test } from 'vitest'
import { catalog, example, Fight, setup, simulate } from '../src/modules/battle'
import type { Cue } from '../src/modules/battle/combat'
import { frameOf } from '../src/modules/battle/framing'
import { alive } from '../src/modules/battle/fx/paint'
import { enqueue, limit, palette, plan, snapshot, styleOf } from '../src/modules/battle/fx/score'
import { challenge } from '../src/apps/game/expedition/river'

test('all catalog entries have a paint palette and the 70 heroes have face crops', () => {
  for (const [id] of catalog.entries()) {
    const b = new Fight({ ...setup(), teams: [example([1]), example([id])] })
    expect(palette[styleOf(b.units[1])]).toHaveLength(2)
    if (id < 70) expect(frameOf(id).transform).toMatch(/^translate\(.+%\) scale\([\d.]+\)$/)
  }
})

test('travel for a real hit, one trail for partial blocks and multiple hits, no phantom attacks for damage over time', () => {
  const { units } = new Fight(setup())
  const from = units[2],
    to = units[6]
  const cue = (kind: Cue['kind'], direct: boolean): Cue => ({ kind, from, to, direct, amount: 10 })
  const shot = plan(units, snapshot(units), [cue('hit', false)], 101, 2).events[0]
  expect(shot).toMatchObject({ travel: 0, secondary: true, art: 'moon', target: 6 })
  const frame = [cue('block', false), cue('hit', true), cue('hit', true)]
  const events = plan(units, snapshot(units), frame, 101, 2).events
  expect(events).toHaveLength(1)
  expect(events[0]).toMatchObject({ blocked: true, secondary: false, source: 2, target: 6 })
  expect(events[0].travel).toBeGreaterThan(0)
  expect(frame).toHaveLength(3)
  expect(plan(units, snapshot(units), frame, 101, 4).events[0].travel).toBeLessThan(events[0].travel)
})

test('new shields, control without damage, death and resurrection trigger only on transitions', () => {
  const b = new Fight(setup())
  const before = snapshot(b.units),
    [a, u] = b.units,
    enemy = b.units[5]
  b.shield(a, u, 0.08, 50)
  b.put(enemy, a, 'mute', 20)
  const next = plan(b.units, before, [], 10, 2)
  expect(next.events.map((e) => e.action)).toEqual(['bind', 'ward'])
  expect(plan(b.units, next.after, [], 11, 2).events).toEqual([])
  u.dead = true
  const fallen = plan(b.units, next.after, [], 12, 2)
  expect(fallen.events.map((e) => e.action)).toEqual(['fall'])
  u.dead = false
  expect(plan(b.units, fallen.after, [], 13, 2).events.map((e) => e.action)).toEqual(['revive'])
})

test('battle effects expire, and the queue keeps ultimates under pressure', () => {
  const b = new Fight(setup()),
    [a, u] = b.units
  const [event] = plan(b.units, snapshot(b.units), [{ kind: 'ultimate', from: a, to: a, amount: 0 }], 52, 1).events
  const cast = { event, start: 0 }
  expect(alive(cast, event.tail - 1)).toBe(true)
  expect(alive(cast, event.tail)).toBe(false)
  const ordinary = plan(b.units, snapshot(b.units), [{ kind: 'heal', from: a, to: u, amount: 1 }], 53, 1).events[0]
  const merged = enqueue(
    [cast],
    Array.from({ length: 100 }, () => ({ event: ordinary, start: 1 })),
  )
  expect(merged).toHaveLength(limit)
  expect(merged).toContain(cast)
})

test('real campaign steps at all speeds retain replay stats, command history and outcome', () => {
  for (const stage of [1, 19, 20]) {
    const input = challenge(stage, example([3, 43, 10, 48, 22], 5), false)
    const saved = JSON.stringify(input)
    const result = simulate(input, true)
    for (const speed of [1, 2, 4]) {
      const b = new Fight(input, true)
      b.cues = []
      let before = snapshot(b.units)
      while (b.outcome === 'playing') {
        b.step()
        const fx = plan(b.units, before, b.cues, b.t, speed)
        before = fx.after
      }
      expect(b.outcome).toBe(result.winner)
      expect(b.t).toBe(result.ticks)
      expect(b.log).toEqual(result.log)
      expect(b.units.map((u) => ({ ...u.stats, side: u.side, slot: u.slot, id: u.id, hp: u.hp }))).toEqual(
        result.stats,
      )
      expect(JSON.stringify(input)).toEqual(saved)
    }
  }
})
