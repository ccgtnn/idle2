import {sleepScore,pose} from './status'
import {day, minute} from '../../core/time'

import {active,emptyTraining,validateTraining,type Training} from './training'
export const levels=[1,2,3] as const
export type Importance=typeof levels[number]
export type RecordData =
 | {kind:'task', title:string, done:boolean, importance:Importance}
 | Training
 | {kind:'sleep', start:number, end:number}
export type Entry = RecordData & {id:number, date:string}
export type Diary = readonly Entry[]
export const kinds = ['sleep','training','task'] as const
export const stages = ['Начало дня','Первый результат','Два результата','Все три результата']

// Sleep belongs to the game day of waking. Other entries keep their original day on edit.
export function save(rows:Diary, now:number, data:RecordData, id?:number):Diary {
 if(data.kind==='training'){
  validateTraining(data)
  id??=rows.find(r=>r.kind==='training'&&r.date===day(now))?.id
 }
 const previous=rows.find(row=>row.id===id)
 if(id!==undefined && previous?.kind!==data.kind)throw Error('Запись не найдена')
 let date=previous?.date??day(now)
 if(data.kind==='sleep'){
  const {start,end}=data
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=end||end>now||end-start>1440*minute)
   throw Error('Проверьте время сна и пробуждения')
  if(rows.some(r=>r.id!==id&&r.kind==='sleep'&&r.start<end&&start<r.end))
   throw Error('Этот сон уже учтён полностью или частично')
  date=day(end)
 }else if(data.kind==='training'){
  if(!active(data))return rows.filter(r=>r.id!==id)
  data={kind:'training',strength:data.strength,pushups:data.pushups,squats:data.squats,abs:data.abs}
 }else{
  if(!levels.includes(data.importance))throw Error('Важность от 1 до 3')
  const title=data.title.trim()
  if(!title||title.length>60)throw Error('Введите название до 60 символов')
  data={...data,title}
 }
 const entry={...data,date,id:id??(rows.at(-1)?.id??0)+1}
 return previous?rows.map(r=>r.id===id?entry:r):[...rows,entry]
}

export function summary(rows:Diary,date:string){
 let night:Extract<Entry,{kind:"sleep"}>|undefined
 let sleep=0, training:Training=emptyTraining(), rewardWeight=0, task=0, total=0
 for(const r of rows){
  if(r.date!==date)continue
  if(r.kind==='sleep'){
   sleep+=(r.end-r.start)/minute
   if(!night||r.end-r.start>night.end-night.start)night=r
  }
  if(r.kind==='training')training=r
  if(r.kind==='task'){total++; if(r.done){task++;rewardWeight+=r.importance}}
 }
 const stage=[sleep,Number(active(training)),task].filter(n=>n>0).length
 const score=night?sleepScore(night.start,night.end):null
 return {score,character:pose(training.strength,score),sleep,training,task,total,stage,rewardWeight}
}
