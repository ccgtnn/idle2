// Trial payouts in wood. Independent of production rates and elapsed time.
export const values={task:10,sleep:30,strength:20,pushups:1,squats:1,abs:1} as const
export type Kind=keyof typeof values
export type Fact={id:string,kind:Kind,units:number}
export type Receipt=Fact & {chapter:number,from:number,amount:number,resource:'wood'}
export type Log=readonly Receipt[]

export function payout(kind:Kind,units:number,chapter:number){
 if(!Object.hasOwn(values,kind)||!Number.isSafeInteger(chapter)||chapter<1||chapter>100||
    !Number.isSafeInteger(units)||units<0)throw Error('Проверьте событие и главу')
 const amount=Math.round(values[kind]*units*1.07**(chapter-1))
 if(!Number.isSafeInteger(amount))throw Error('Слишком большая награда')
 return amount
}

export function settle(log:Log,event:Fact,chapter:number){
 const {kind,id,units}=event
 if(typeof id!=='string'||!id.trim()||!Number.isSafeInteger(units)||units<0||
    (kind==='task'&&units>3)||((kind==='sleep'||kind==='strength')&&units>1))
  throw Error('Некорректное событие')
 const from=log.reduce((n,r)=>r.id===id&&r.kind===kind?Math.max(n,r.units):n,0)
 // Round cumulatively within each chapter so splitting a set cannot increase its payout.
 const paidHere=log.reduce((n,r)=>r.id===id&&r.kind===kind&&r.chapter===chapter?n+r.units-r.from:n,0)
 const amount=payout(kind,paidHere+Math.max(0,units-from),chapter)-payout(kind,paidHere,chapter)
 if(!amount)return {log,amount}
 const receipt:Receipt={id,kind,units,from,amount,chapter,resource:'wood'}
 return {log:[...log,receipt],amount}
}

// Persist only simulated receipts, never a resource balance or personal diary.
export function readLog(text:string|null):Log{
 if(text===null)return []
 const data=JSON.parse(text)
 if(!Array.isArray(data))throw Error('Некорректный журнал')
 let log:Log=[]
 for(const r of data){
  if(typeof r.id!=='string'||!r.id.startsWith('demo-'))throw Error('Нет события')
  const next=settle(log,{id:r.id,kind:r.kind,units:r.units},r.chapter)
  if(!next.amount||next.amount!==r.amount||next.log.at(-1)?.from!==r.from||r.resource!=='wood')
   throw Error('Некорректная квитанция')
  log=next.log
 }
 return log
}
