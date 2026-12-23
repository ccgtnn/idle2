export const stages = [1,2,3,4,5].map(level=>({level,radius:10*level,cost:level*3}))
export function light(level:number) {
  const stage=stages[level-1]
  if (!stage) throw Error('Нет такой ступени')
  return {cost:stage.cost, radius:stage.radius}
}
