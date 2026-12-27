import { Fight, simulate } from './engine'
import { validate, version, type Input, type Team } from './model'
export * from './model'
export { Fight, simulate } from './engine'
export function series(input: Input, n: number) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 10000) throw Error('1–10000 боёв')
  const initial = new Fight(input)
  const totals = initial.units.map((u) => ({
    ...u.stats,
    side: u.side,
    slot: u.slot,
    id: u.id,
    casts: 0,
    survived: 0,
  }))
  let wins = 0,
    draws = 0,
    duration = 0
  for (let i = 0; i < n; i++) {
    const r = simulate({ ...input, seed: (input.seed + i) >>> 0 })
    wins += +(r.winner === 'A')
    draws += +(r.winner === 'draw')
    duration += r.ticks
    r.stats.forEach((x, j) => {
      const y = totals[j]
      for (const key of ['damage', 'healing', 'absorb', 'control', 'alive', 'firstUlt', 'ults'] as const)
        y[key] += x[key]
      y.casts += +(x.firstUlt > 0)
      y.survived += +(x.hp > 0)
    })
  }
  return { wins, draws, duration, n, totals }
}
// Campaign owns persistence. One immutable checkpoint per duel, safe to retry.
export type Stage = { id: string; seed: number; enemies: Team[] }
export type Checkpoint = { stage: number; locked: Record<number, Team>; key: string }
export const start = (): Checkpoint => ({ stage: 0, locked: {}, key: '' })
export function advance(route: Stage[], teams: Team[], save: Checkpoint) {
  const level = route[save.stage]
  if (!level) return { status: 'done', save } as const
  const n = level.enemies.length,
    key = JSON.stringify([version, level])
  if (!n || n > 6 || (save.key && save.key !== key)) throw Error('Изменились условия этапа')
  const ids = new Set<number>()
  let next = -1
  for (let i = 0; i < n; i++) {
    const team = save.locked[i] ?? teams[i]
    if (!team) throw Error('Не хватает отрядов')
    validate({ version, manual: false, commands: [], seed: level.seed, teams: [team, level.enemies[i]] })
    if (!save.locked[i] && next < 0) next = i
    for (const unit of team)
      if (unit) {
        if (ids.has(unit.id) || unit.id >= 70) throw Error('Повтор бойца или противник в отряде')
        ids.add(unit.id)
      }
  }
  if (next < 0) throw Error('Нет активной группы')
  const result = simulate({
    version,
    manual: false,
    commands: [],
    seed: (level.seed + next) >>> 0,
    teams: [teams[next], level.enemies[next]],
  })
  if (result.winner !== 'A') return { status: 'blocked', save, result } as const
  const locked = { ...save.locked, [next]: teams[next].map((x) => x && { ...x }) }
  return Object.keys(locked).length === n
    ? ({ status: 'cleared', save: { ...start(), stage: save.stage + 1 }, result } as const)
    : ({ status: 'group', save: { ...save, key, locked }, result } as const)
}
export function march(route: Stage[], teams: Team[], initial = start()) {
  let save = initial
  for (;;) {
    const step = advance(route, teams, save)
    if (step.status === 'done' || step.status === 'blocked') return step
    save = step.save
  }
}
export { displacement } from './movement'
