import {harvest} from '../modules/grove'
import {light} from '../modules/beacon'
import {minute} from '../core/time'

export const initial=(time:number)=>({time,grove:1,beacon:1,work:0,flashes:0})
export type World=ReturnType<typeof initial>
export const dawn=()=>initial(Date.parse('2026-12-23T03:59:00+05:00'))
export type Action={kind:'advance',to:number}|{kind:'grove'|'beacon',level:number}|{kind:'light'}
export function apply(w:Readonly<World>,a:Action):World {
  if(a.kind==='advance'){
    const time=Math.max(w.time,a.to)
    const work=w.work+harvest(time-w.time,w.grove)
    if(!Number.isSafeInteger(work)) throw Error('Неверное время')
    return {...w,time,work}
  }
  if(a.kind==='light'){
    const cost=light(w.beacon).cost*minute
    if(w.work<cost)throw Error('Сначала накопи росу в роще')
    return {...w,work:w.work-cost,flashes:w.flashes+1}
  }
  if(!Number.isInteger(a.level)||a.level<1||a.level>5)throw Error('Недоступный уровень')
  return {...w,[a.kind]:a.level}
}
