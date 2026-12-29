import {seasonTicks} from './calendar'

export const honeyTypes={
 meadowHoney:{level:1,flowers:'Луговые цветы',fee:6,water:1,ticks:200,season:0},
 buckwheatHoney:{level:2,flowers:'Гречиха',fee:12,water:2,ticks:280,season:2},
 lindenHoney:{level:3,flowers:'Липовый цвет',fee:18,water:3,ticks:360,season:1}
} as const
export type Honey=keyof typeof honeyTypes
export const honeyIds=Object.keys(honeyTypes) as Honey[]
export const apiaryPrices=[75,110,185] as const
export type ApiaryLevel=1|2|3
export type HoneyJob={id:number,item:Honey,startedAt:number,readyAt:number}
export type ApiaryState={level:ApiaryLevel,serial:number,job:HoneyJob|null}
export type ApiaryOwner={apiary?:ApiaryState}
export const apiaryLevel=(s:ApiaryOwner)=>s.apiary?.level??0
export const apiaryCost=(s:ApiaryOwner)=>apiaryPrices.find((_,i)=>i===apiaryLevel(s))??0
// Fixed once at sowing; crossing a season does not retime the harvest.
export function honeyDuration(item:Honey,tick:number){
 const def=honeyTypes[item]
 return def.ticks*(Math.floor(tick/seasonTicks)%4===def.season ? .75 : 1)
}
export const honeyReady=(s:ApiaryOwner&{tick:number})=>!!s.apiary?.job&&s.tick>=s.apiary.job.readyAt
