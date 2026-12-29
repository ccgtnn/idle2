// Presentation only. Read the resolved step once, never hold on to the engine's cue array.
import type { Cue } from '../combat'
import type { Unit } from '../model'

export const palette = {
  blade: ['#ff8036', '#ffde79'],
  grove: ['#13e5b2', '#d5ff8b'],
  frost: ['#409aff', '#98ffff'],
  moon: ['#9963ff', '#8efaff'],
  spore: ['#f631ab', '#ffb6f6'],
  star: ['#697bff', '#ffdf96'],
  fire: ['#ff371c', '#ffba32'],
  storm: ['#3b89ff', '#a6fdff'],
  arrow: ['#08eeca', '#fffbab'],
  rose: ['#ff416b', '#ffca9a'],
  venom: ['#aad727', '#e9ff7b'],
  claw: ['#3478f4', '#c5ffff'],
  heal: ['#06de8a', '#bcffaf'],
  guard: ['#149bff', '#96faff'],
  ash: ['#ffa136', '#fffac1'],
} as const
export type Art = keyof typeof palette
const signatures: Partial<Record<number, Art>> = {
  1: 'rose',
  2: 'claw',
  3: 'grove',
  4: 'moon',
  5: 'claw',
  6: 'venom',
  8: 'rose',
  9: 'spore',
  10: 'moon',
  11: 'storm',
  12: 'frost',
  14: 'fire',
  16: 'spore',
  19: 'star',
  21: 'frost',
  24: 'blade',
  26: 'grove',
  30: 'moon',
  33: 'claw',
  34: 'frost',
  35: 'rose',
  36: 'grove',
  40: 'star',
  43: 'fire',
  44: 'moon',
  45: 'frost',
  46: 'spore',
  47: 'fire',
  48: 'storm',
  52: 'moon',
  53: 'rose',
  55: 'storm',
  56: 'grove',
  66: 'moon',
  67: 'frost',
  70: 'blade',
  71: 'claw',
  72: 'spore',
  73: 'grove',
  74: 'fire',
}
export function styleOf(u: Unit): Art {
  return (
    signatures[u.id] ??
    (u.role === 'стрелок' ? 'arrow' : u.role === 'лекарь' ? 'grove' : u.ranged ? 'star' : 'blade')
  )
}
export const slot = (u: Unit) => 5 * u.side + u.slot
export type Action = 'strike' | 'ward' | 'mend' | 'cast' | 'fall' | 'revive' | 'bind'
export interface Event {
  action: Action
  source: number
  target: number
  art: Art
  seed: number
  travel: number
  tail: number
  ultimate: boolean
  size: number
  bow: boolean
  close: boolean
  blocked: boolean
  secondary: boolean
  volley: boolean
  boss: boolean
}
export const limit = 26
const states = ['sleep', 'stun', 'air', 'mute', 'lock', 'disarm']
export function snapshot(units: Unit[]) {
  return units.map((u) => ({ dead: u.dead, shield: u.shields, state: states.find((k) => u.has(k)) }))
}

// The same source + target may produce multiple damage entries and a partial block.
// Keep one trail, but let the UI retain separate numbers for each kind.
export function plan(
  units: Unit[],
  before: ReturnType<typeof snapshot>,
  frame: Cue[],
  tick: number,
  speed: number,
) {
  const after = snapshot(units)
  const casts = new Set(frame.filter((c) => c.kind === 'ultimate').map((c) => c.from))
  const shots = new Map<string, Event>()
  const events: Event[] = []
  const focused = units.length <= 4
  const tempo = speed === 4 ? 0.68 : speed === 2 ? 0.86 : 1
  function add(action: Action, from: Unit, to: Unit, secondary = false) {
    const source = slot(from),
      target = slot(to),
      ultimate = casts.has(from) && !secondary
    const seed = (tick * 661 + source * 103 + target * 787) % 997
    const art =
      action === 'fall'
        ? 'ash'
        : action === 'ward'
          ? 'guard'
          : action === 'mend' || action === 'revive'
            ? 'heal'
            : styleOf(from)
    const close = !from.ranged && action === 'strike'
    const bow = from.role === 'стрелок' && action === 'strike'
    const travels = !secondary && from !== to
    const travel = travels ? Math.round((ultimate ? 205 : close ? 132 : focused ? 218 : 175) * tempo) : 0
    const tail = Math.round(
      (action === 'cast' || action === 'revive' || action === 'fall'
        ? 820
        : ultimate
          ? 680
          : secondary
            ? 315
            : action === 'mend' || action === 'ward'
              ? 585
              : 435) * tempo,
    )
    const size = (focused ? 1.22 : 1) * (ultimate ? 1.32 : secondary ? 0.68 : 1) * (speed === 4 ? 0.87 : 1)
    const e: Event = {
      action,
      source,
      target,
      art,
      seed,
      ultimate,
      travel,
      tail,
      size,
      bow,
      close,
      blocked: false,
      secondary,
      volley: false,
      boss: from.id === 74,
    }
    events.push(e)
    return e
  }
  for (const from of casts) add('cast', from, from)
  for (const { kind, from, to, direct } of frame) {
    if (kind === 'ultimate') continue
    const action = kind === 'heal' ? 'mend' : 'strike'
    const key = slot(from) + '/' + slot(to) + action
    let e = shots.get(key)
    if (e?.secondary && direct && !from.dead) {
      // A simultaneous periodic effect must not suppress the real attack.
      const at = events.indexOf(e)
      const primary = add(action, from, to)
      primary.blocked = e.blocked
      events.splice(at, 1)
      e = primary
      shots.set(key, e)
    }
    if (!e) {
      e = add(action, from, to, direct === false || from.dead)
      shots.set(key, e)
    }
    if (kind === 'block') e.blocked = true
  }
  const counts = new Map<number, number>()
  for (const e of shots.values()) counts.set(e.source, (counts.get(e.source) ?? 0) + 1)
  for (const e of shots.values()) e.volley = counts.get(e.source)! > 1
  units.forEach((u, i) => {
    const prev = before[i],
      now = after[i]
    if (prev.dead !== now.dead) add(now.dead ? 'fall' : 'revive', u, u)
    if (now.dead) return
    if (now.shield > prev.shield) add('ward', u, u)
    if (now.state && now.state !== prev.state) {
      const source = u.src(now.state)!
      if (!shots.has(slot(source) + '/' + slot(u) + 'strike')) add('bind', source, u)
    }
  })
  return { events, after }
}

export function enqueue<T extends { event: Event }>(list: T[], next: T[]) {
  const merged = list.concat(next)
  if (merged.length <= limit) return merged
  // Keep signature moments even when an entire wave strikes in the same step.
  const weight = (x: T) =>
    x.event.action === 'fall' || x.event.action === 'revive' ? 3 : x.event.ultimate ? 2 : x.event.secondary ? 0 : 1
  return merged.sort((a, b) => weight(a) - weight(b)).slice(-limit)
}
