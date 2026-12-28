export const roles = {
  страж: [3200, 95, 160, 0.85],
  воин: [2400, 150, 100, 1],
  стрелок: [1750, 160, 60, 1.15],
  маг: [1650, 180, 55, 0.9],
  лекарь: [1850, 145, 70, 1],
  поддержка: [2000, 130, 85, 1],
}
// Laboratory tuning relative to role, independent of growth and summon rates.
const tuning: Partial<Record<number, [number, number]>> = {
  0: [1.08, 1.1],
  1: [0.92, 0.96],
  6: [1, 1.025],
  9: [0.95, 0.94],
  10: [1.05, 1],
  13: [1.05, 1.16],
  14: [1.08, 1.1],
  16: [1.12, 1.16],
  22: [1, 1.16],
  25: [0.84, 1],
  26: [1.1, 1.12],
  27: [1, 0.88],
  28: [1, 1.1],
  32: [0.79, 1],
  33: [1, 0.88],
  35: [1.05, 1.1],
  36: [0.83, 0.94],
  37: [1.08, 1.18],
  40: [1, 0.97],
  41: [1.12, 1.15],
  42: [1, 0.9],
  45: [1.05, 1.08],
  46: [1.09, 1.16],
  47: [1.06, 1.1],
  39: [1, 1.05],
  18: [1, 1.08],
  19: [1, 1.12],
  48: [1.05, 1.04],
  15: [1, 0.95],
  38: [1, 1.06],
  31: [1, 1.07],
  71: [1.13, 1.16],
  73: [1, 0.89],
  74: [7, 2.35],
}

// IDs follow the versioned battle catalog (SSR, SR, R, then enemies).
export function combatStats(id: number, role: string, rank: string, level: number, stars: number) {
  if (!Object.hasOwn(roles, role)) throw Error('Неизвестная роль ' + role)
  const [hp, atk, def, speed] = roles[role as keyof typeof roles]
  const g = (1 + 0.15 * stars) * (1 + 0.05 * (level - 1))
  const m = g * Math.sqrt(rank === 'R' ? 0.55 : rank === 'SR' ? 0.75 : 1)
  const [health, strength] = tuning[id] ?? [1, 1]
  return { g, hp: Math.round(hp * m * health), atk: Math.round(atk * m * strength), def: def * g, speed }
}

export type GearBonus=[number,number,number,number]
export function outfit(base:ReturnType<typeof combatStats>,gear?:GearBonus){
 if(!gear)return base
 const scale=(i:number)=>1+gear[i]/1000
 return {...base,hp:Math.round(base.hp*scale(0)),atk:Math.round(base.atk*scale(1)),def:base.def*scale(2),speed:base.speed*scale(3)}
}
