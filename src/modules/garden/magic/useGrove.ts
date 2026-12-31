import {delay,repeat} from '../../../core/garden-browser'
import {browserSlot,downloadSnapshot} from '../../../core/browser-snapshot'
import {browserTime} from '../../../core/browser-time'
import {tick} from './grove'
import {key,restore} from './save'
import {start} from './state'
export type Action=(run:()=>boolean,success:string,denied?:string)=>boolean
export function useGrove(
 {reactive,ref,onMounted,onUnmounted}:Pick<typeof import('vue'),'reactive'|'ref'|'onMounted'|'onUnmounted'>,
 hosted:boolean
){
 const slot=browserSlot(hosted?'idle2.game.alchemy.v1':key)
 const raw=slot.read(),loaded=raw===null?null:restore(raw)
 if(raw!==null&&!loaded)slot.protect()
 const s=reactive(loaded??start(browserTime()))
 const status=ref(slot.status()),message=ref(''),error=ref('')
 const save=(recover=false)=>{status.value=slot.write(JSON.stringify(s),recover)}
 let interval:number|undefined,hide:number|undefined,stop:(()=>void)|undefined
 function notify(text:string){
  message.value=text
  clearTimeout(hide)
  hide=delay(()=>message.value='',2300)
 }
 function pulse(){
  const before=s.job?s.bottles.reduce((n,v)=>n+v,0):null
  if(tick(s,browserTime()))save()
  if(before!==null&&!s.job){
   const count=s.bottles.reduce((n,v)=>n+v,0)-before
   notify(count===1?'Настой готов. Флакон в лаборатории.':'Серия готова · Флаконов '+count)
  }
 }
 const act:Action=(run,ok,no)=>{
  pulse()
  const success=run()
  if(success)save()
  if(!success||ok)notify(success?ok:no??'Пока недоступно. Проверь запасы.')
  return success
 }
 const download=()=>downloadSnapshot(JSON.stringify(s),'Fellaria-Alchemy-Save.json')
 async function load(e:Event){
  const input=e.target as HTMLInputElement,file=input.files?.[0]
  input.value=''
  if(!file)return false
  try{
   const value=file.size<=100000?restore(await file.text()):null
   if(!value){error.value='Нужен файл алхимического сада.';return false}
   if(slot.external()==='conflict'){error.value='Прогресс в другой вкладке изменился. Обнови страницу.';return false}
   Object.assign(s,value)
   tick(s,browserTime())
   save(status.value==='protected')
   notify('Алхимический сад восстановлен.')
   return true
  }catch{error.value='Не удалось прочитать файл.';return false}
 }
 onMounted(()=>{
  pulse(); save()
  interval=repeat(pulse,1000)
  stop=slot.listen(()=>{pulse();save()},v=>status.value=v)
 })
 onUnmounted(()=>{clearTimeout(hide);clearInterval(interval);stop?.()})
 return {s,status,message,notify,error,act,download,load}
}
