import {localFile} from '../../core/local-file'
import {currentTime} from '../../core/live-clock'
import {encode,type JourneyHost,type Profile} from '../../modules/dungeon/contract'
import type {Progress} from '../progress/session'
import type {Game} from '../progress/settle'
import {bindRun,dungeonKey,dungeonOperation,projection,type Request} from './dungeon'

const cache=(key:string)=>localFile('idle2.game.dungeon.'+key)
// The archive can be installed again on a device with a newer board for the same entry.
// Keep the receipt identity, but never share a writable board with that old profile.
export function restoredGame(s:Game):Game{
 if(!s.dungeon?.key)return s
 return {...s,dungeon:{...s.dungeon,localSlot:crypto.randomUUID()}}
}
type Frame={at:number,snapshot:string,abandon:boolean,done:boolean}
export function readFrame(s:Game,raw:string){
 const frame:Frame=JSON.parse(raw)
 if(typeof frame.done!=='boolean'||typeof frame.abandon!=='boolean'||(!frame.done&&frame.abandon))throw Error('Повреждён спуск')
 const p=bindRun(projection(s,0),frame.snapshot,frame.done)
 if(frame.done)dungeonOperation({...s},{kind:'end',key:s.dungeon!.key,snapshot:frame.snapshot,abandon:frame.abandon},frame.at,'check')
 return {p,frame}
}
export function includeDescent(text:string){
 const copy=JSON.parse(text),s:Game=copy.current
 if(!s.dungeon?.key)return text
 const raw=cache(s.dungeon.localSlot??s.dungeon.key).read()??s.dungeon.resume
 delete s.dungeon.localSlot
 if(raw){readFrame(s,raw);s.dungeon.resume=raw}
 return JSON.stringify(copy)
}
export async function connect(progress:Progress,close:()=>void):Promise<JourneyHost>{
 const current=()=>progress.current.value!
 if(!current()||progress.warning.value)throw Error('Сначала проверьте сохранение игры')
 let key=current().dungeon?.key??''
 let slot=current().dungeon?.localSlot??key
 let file=cache(slot)
 let profile=projection(current(),currentTime())
 async function apply(request:Request,at:number){
  const id=crypto.randomUUID()
  await progress.perform(id,dungeonKey(request,at),s=>dungeonOperation(s,request,at,id))
  return projection(current(),at)
 }
 async function finish(frame:Frame,at:number){
  const result=await apply({kind:'end',key,snapshot:frame.snapshot,abandon:frame.abandon},at)
  try{localStorage.removeItem('idle2.game.dungeon.'+slot)}catch{/* settled key is never reused */}
  return result
 }
 if(key){
  const raw=file.read()??current().dungeon?.resume
  if(raw){
   const {p,frame}=readFrame(current(),raw)
   profile=frame.done?await finish(frame,frame.at):p
  }
 }
 return {profile,close,edit:e=>apply(e,currentTime()),
  async start(hero,floor,fee){
   // Check browser storage before charging. The entry transaction holds a restart point.
   const probe=cache('probe')
   probe.read()
   if(!probe.write('1'))throw Error('Хранилище занято')
   const result=await apply({kind:'start',hero,floor,fee,modern:true,campaign:true,tree:true},currentTime())
   key=current().dungeon!.key
   slot=key
   file=cache(slot);file.read()
   return result
  },
  record(next,run,abandon,at){
   const frame={at,snapshot:encode({...next,run,crystals:0,gold:0,ore:0,inventory:{3:0,7:0,11:0}}),abandon,done:!next.run}
   if(!file.write(JSON.stringify(frame)))throw Error('Спуск изменён в другой вкладке')
   if(frame.done)return finish(frame,at)
  }
 }
}
