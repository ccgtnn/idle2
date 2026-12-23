import {calendarDate,minute} from '../../core/time'
import {noon} from '../../core/calendar'
import {levels,type Diary,type Entry} from './index'
import {active,validateTraining} from './training'

export const encode=(rows:Diary)=>JSON.stringify({format:'idle2-diary',version:1,rows})

function check(valid:boolean):asserts valid{
 if(!valid)throw Error('Некорректная копия дневника')
}
export function decode(text:string,today:string):Diary{
 const data=JSON.parse(text)
 check(data?.format==='idle2-diary'&&data.version===1&&Array.isArray(data.rows))
 const rows:Entry[]=[]
 const workouts=new Set<string>(), nights=new Set<string>()
 const intervals:{start:number,end:number}[]=[]
 for(const row of data.rows){
  check(!!row&&typeof row==='object')
  const {date,id,kind}=row
  check(Number.isSafeInteger(id)&&id>(rows.at(-1)?.id??0)&&id<Number.MAX_SAFE_INTEGER)
  check(typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&date<=today&&calendarDate(noon(date))===date)
  if(kind==='task'){
   const {importance,title,done}=row
   check(levels.includes(importance)&&typeof done==='boolean'&&typeof title==='string'&&
    title.length>0&&title.length<=60&&title.trim()===title)
   rows.push({id,date,kind,importance,title,done})
  }else if(kind==='training'){
   validateTraining(row)
   check(active(row)&&!workouts.has(date))
   workouts.add(date)
   const {strength,pushups,squats,abs}=row
   rows.push({id,date,kind,strength,pushups,squats,abs})
  }else{
   const {start,end}=row
   check(kind==='sleep'&&Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&
    start%minute===0&&end%minute===0&&start<end&&end-start<=1440*minute&&
    calendarDate(end)===date&&!nights.has(date))
   nights.add(date)
   intervals.push({start,end})
   rows.push({id,date,kind,start,end})
  }
 }
 intervals.sort((a,b)=>a.start-b.start)
 for(let i=1;i<intervals.length;i++)check(intervals[i-1].end<=intervals[i].start)
 return rows
}

// A transfer must not introduce a completed night before its wake time.
// Existing local files still open when the device clock moves backwards.
export function importDiary(text:string,now:number){
 const rows=decode(text,calendarDate(now))
 if(rows.some(r=>r.kind==='sleep'&&r.end>now))throw Error('Подъём ещё не наступил')
 return rows
}
