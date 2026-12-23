// One unit of work is one minute at level 1. Never round per visit.
export const stages = [1,2,3,4,5].map(level=>({level,rate:level*60}))
export function harvest(elapsedMs:number, level:number) {
  if (!stages[level-1] || elapsedMs<0) throw Error('Некорректная выработка')
  return elapsedMs*level
}
