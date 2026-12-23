import {clock,minute} from '../../core/time'

// shtab2/src/modules/sleep/domain/score.ts, default target 23:00–09:00.
// The core supplies Yekaterinburg wall time. Anchor goals to waking, not the game day.
export function sleepScore(start:number,end:number){
 const [hours,minutes]=clock(end).split(':').map(Number)
 const midnight=end-(hours*60+minutes)*minute-end%minute
 const lateBed=Math.max(0,start-(midnight-60*minute))
 const lateWake=Math.max(0,end-(midnight+540*minute))
 const short=Math.max(0,420*minute-(end-start))
 const bedPart=Math.max(0,150*minute-lateBed)
 const wakePart=Math.max(0,150*minute-lateWake-short)
 return Math.round((bedPart+wakePart)/(3*minute))/10
}

export const poses={
 walking:'Обычный',strong:'Силовая',tired:'Плохой сон',both:'Оба условия'
}
export const poorSleepBelow=7
export function pose(strength:boolean,score:number|null):keyof typeof poses{
 const tired=score!==null&&score<poorSleepBelow
 return strength?(tired?'both':'strong'):(tired?'tired':'walking')
}
