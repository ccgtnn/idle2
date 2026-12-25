import {maxHp} from './tree'
import {decode,encode,refresh,portals,type Profile} from './progress'
type FileStore={read:()=>string|null,write:(text:string)=>boolean}
type Box<T>={value:T}
export function journeyStore(file:FileStore,currentTime:()=>number,profile:Box<Profile>,warning:Box<string>,conflict:Box<boolean>){
let memoryOnly=false
try{
 const raw=file.read()
 if(raw){
  try{profile.value=decode(raw)}
  catch{memoryOnly=true;warning.value='Сохранение повреждено. Исходная копия сохранена, игра временная.'}
 }
}catch{memoryOnly=true;warning.value='Браузер запретил сохранение. Прогресс доступен до закрытия.'}
let lastSave=0
function save(next:Profile){
 if(conflict.value)return false
 if(!memoryOnly){
  try{
   if(!file.write(encode(next))){conflict.value=true;return false}
  }catch{
   memoryOnly=true
   warning.value='Не удалось записать прогресс. До закрытия он доступен в этой вкладке.'
  }
 }
 profile.value=next
 lastSave=currentTime()
 return true
}
function supply(){
 if(profile.value.run)return
 const a=refresh(profile.value,currentTime()),inventory={...a.inventory}
 for(const n of portals)inventory[n]++
 save({...a,hp:maxHp(a.build),xp:(a.xp??0)+25000,crystals:a.crystals+1000,inventory})
}
 return {supply,save,due:()=>currentTime()-lastSave>=1000}
}
