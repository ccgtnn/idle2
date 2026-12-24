// Numerators represent half-units per hour multiplied by elapsed milliseconds.
export const denominator=7_200_000
export const week=168*3_600_000
export const price={gold:480,wood:40}
export const hourly={1:{gold:120,wood:10},2:{gold:150,wood:12.5}}
export function production(level:1|2,elapsed:number,goldCarry:number,woodCarry:number){
 const duration=Math.min(week,Math.max(0,elapsed))
 const gold=hourly[level].gold*2*duration+goldCarry
 const wood=hourly[level].wood*2*duration+woodCarry
 return {duration,gold:Math.floor(gold/denominator),wood:Math.floor(wood/denominator),
  goldCarry:gold%denominator,woodCarry:wood%denominator}
}

// Remaining time from the current projection. Keep partial units in both balances.
export function upgradeWait(stock:{gold?:number,wood?:number},income:ReturnType<typeof production>){
 const wait=(key:'gold'|'wood',carry:number)=>{
  const units=Math.max(0,price[key]-(stock[key]??0)-income[key])
  return Math.ceil((units*denominator-carry)/(2*hourly[1][key]))
 }
 return Math.max(0,wait('gold',income.goldCarry),wait('wood',income.woodCarry))
}
