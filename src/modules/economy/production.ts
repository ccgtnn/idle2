// Numerators represent half-units per hour multiplied by elapsed milliseconds.
export const denominator=7_200_000
export const week=168*3_600_000
export const price={gold:480,wood:40}
export const hourly={1:{gold:120,wood:10},2:{gold:150,wood:12.5}}
export const staffBonus=20
export function rates(level:1|2,count=0){
 if(!Number.isInteger(count)||count<0||count>level)throw Error('Проверьте число помощниц')
 // Both rates stay exact in half-units even with two helpers.
 const factor=100+staffBonus*count
 return {gold:hourly[level].gold*factor/100,wood:hourly[level].wood*factor/100}
}
export function production(level:1|2,elapsed:number,goldCarry:number,woodCarry:number,count=0){
 const rate=rates(level,count)
 const duration=Math.min(week,Math.max(0,elapsed))
 const gold=rate.gold*2*duration+goldCarry
 const wood=rate.wood*2*duration+woodCarry
 return {duration,gold:Math.floor(gold/denominator),wood:Math.floor(wood/denominator),
  goldCarry:gold%denominator,woodCarry:wood%denominator}
}

// Remaining time from the current projection. Keep partial units in both balances.
export function upgradeWait(stock:{gold?:number,wood?:number},income:ReturnType<typeof production>,count=0){
 const rate=rates(1,count)
 const wait=(key:'gold'|'wood',carry:number)=>{
  const units=Math.max(0,price[key]-(stock[key]??0)-income[key])
  return Math.ceil((units*denominator-carry)/(2*rate[key]))
 }
 return Math.max(0,wait('gold',income.goldCarry),wait('wood',income.woodCarry))
}
