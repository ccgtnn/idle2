// Trial values. Only the inventory may apply the quoted amounts.
export const stages=[
 {level:1,rate:10,price:300},
 {level:2,rate:15,price:600},
 {level:3,rate:20,price:1200},
 {level:4,rate:25,price:2400},
 {level:5,rate:30,price:null}
] as const
export const periods=[1,30,365] as const
export const weights=[0,1,2,3] as const

// A scenario repeats one day at a fixed level. No automatic upgrades or balances.
export function forecast(level:number,days:number,weight:number){
 const stage=stages.find(s=>s.level===level)
 if(!stage||!periods.some(d=>d===days)||!weights.some(w=>w===weight))
  throw Error('Недопустимый сценарий')
 const {rate,price}=stage
 const base=rate*24*days
 const reward=rate*weight*days
 const total=base+reward
 const upgrade=price===null?null:{
  price,after:total-price,nextRate:stages[level].rate
 }
 return {rate,base,reward,total,upgrade}
}
