import type { Unit } from './model'

// Read the resolved row, never the attempted skill. Roots, wards and cleanses
// can cancel a move, and refreshing it can change both its source and expiry.
export function displacement(u: Unit, tick: number) {
  if (u.dead || u.row === +(u.slot >= 2)) return
  const effect = u.effects.get(u.row ? 'back' : 'front')
  if (!effect || effect.end <= tick) return
  const source = effect.from
  const kind = source === u ? 'dash' : source.side === u.side ? 'assist' : 'forced'
  const action = kind === 'dash' ? (u.row ? 'Рывок в тыл' : 'Рывок вперёд')
    : kind === 'assist' ? (u.row ? 'Отвод в тыл' : 'Выход вперёд')
    : u.row ? 'Отброс' : 'Притяжение'
  const label = source === u ? u.name : source.name + ' → ' + u.name
  return {
    unit: u, kind, label, action, end: effect.end,
    seconds: Math.ceil((effect.end - tick) / 10),
    arrow: u.side === u.row ? '↑' : '↓',
  }
}
