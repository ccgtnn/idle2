import {day, minute} from '../../core/time'

export type RecordData =
 | {kind:'task', title:string, done:boolean}
 | {kind:'training', title:string, minutes:number}
 | {kind:'sleep', start:number, end:number}
export type Entry = RecordData & {id:number, date:string}
export type Diary = readonly Entry[]
export const kinds = ['sleep','training','task'] as const
export const stages = ['Начало дня','Первый результат','Два результата','Все три результата']

// Sleep belongs to the game day of waking. Other entries keep their original day on edit.
export function save(rows:Diary, now:number, data:RecordData, id?:number):Diary {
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
 }else{
  const title=data.title.trim()
  if(!title||title.length>60)throw Error('Введите название до 60 символов')
  if(data.kind==='training'&&(!Number.isInteger(data.minutes)||data.minutes<1||data.minutes>1440))
   throw Error('Укажите от 1 до 1440 целых минут')
  data={...data,title}
 }
 const entry={...data,date,id:id??(rows.at(-1)?.id??0)+1}
 return previous?rows.map(r=>r.id===id?entry:r):[...rows,entry]
}

export function summary(rows:Diary,date:string){
 let sleep=0, training=0, task=0, total=0
 for(const r of rows){
  if(r.date!==date)continue
  if(r.kind==='sleep')sleep+=(r.end-r.start)/minute
  if(r.kind==='training')training+=r.minutes
  if(r.kind==='task'){total++; if(r.done)task++}
 }
 const stage=[sleep,training,task].filter(n=>n>0).length
 return {sleep,training,task,total,stage}
}
