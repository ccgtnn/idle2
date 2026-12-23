import {people,type Person} from './personality'
import {promise,type Memory} from './memory'
export const stages=['Знакомство','Дружба','Влюблённость','Любовь'] as const
export type Stage=typeof stages[number]
export const labels=['Симпатия','Доверие','Привязанность','Любовь']
const presets:Record<Stage,number[]>={
 'Знакомство':[18,12,6,0],'Дружба':[46,48,34,12],'Влюблённость':[76,72,64,58],'Любовь':[91,85,87,90]
}
export function progress(person:Person,base:Stage,m:Memory){
 const status=promise(m),s=people[person].sensitivity
 const kept=status==='kept',broken=status==='broken'
 const gains=[
  (m.includes('arrive')?5:0)+(m.includes('share')?6:0)-(m.includes('dismiss')?6:0),
  (kept?s:broken?-s:0)+(m.includes('sorry')?5:0)-(m.includes('dismiss')?5:0),
  (kept?7:0)+(m.includes('listen')?5:0)+(m.includes('stay')?3:0),
  (m.includes('confess')?24:0)+(kept?4:0)
 ]
 const scores=presets[base].map((n,i)=>Math.max(0,Math.min(100,n+gains[i])))
 const stage:Stage=m.includes('confess')?'Любовь':base==='Знакомство'&&kept&&m.includes('share')?'Дружба':base
 const canConfess=stage==='Влюблённость'&&scores[1]>=70&&scores[2]>=65
 const mood=broken?(m.includes('sorry')?'Оттаивает':m.includes('dismiss')?'Замкнулась':'Задета'):
  m.includes('confess')?'Счастлива':kept?'Рада встрече':'Спокойна'
 return {scores,stage,canConfess,mood}
}
