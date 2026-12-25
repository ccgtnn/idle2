import type {JourneyHost} from './contract'
import {type Edit} from './tree'
import {checkpoint} from './progress'
import {currentTime} from '../../core/live-clock'
import {type Battle} from "./battle"
import type {Profile} from './profile'
import type {Board} from './index'
type Box<T>={value:T}
export function journeySession(host:JourneyHost,refs:{
 profile:Box<Profile>,journey:Box<boolean>,pending:Box<boolean>,conflict:Box<boolean>,
 warning:Box<string>,earnedXP:Box<number>,paidDiamonds:Box<number>
}){
const {profile,journey,pending,conflict,warning,earnedXP,paidDiamonds}=refs
let lastSave=0
const due=()=>currentTime()-lastSave>=1000
function failed(e:unknown){
 conflict.value=true
 warning.value=e instanceof Error?e.message:'Ошибка сохранения'
}
function record(f:Battle,b:Board,abandonRun=false){
 if(!journey.value||!profile.value.run)return
 if(pending.value||conflict.value)return
 const run={fight:f,board:b}
 const at=currentTime()
 const next=checkpoint(profile.value,run,at,abandonRun)
 try{
  const result=host.record(next,run,abandonRun,at)
  if(!next.run){
   earnedXP.value=(next.xp??0)-(profile.value.xp??0)
   paidDiamonds.value=next.crystals-profile.value.crystals
  }
  profile.value=next
  warning.value=host.warning??''
  lastSave=at
  if(result){
   pending.value=true
   result.then(p=>profile.value=p).catch(failed).finally(()=>pending.value=false)
  }
 }catch(e){failed(e)}
}
async function invest(e:Edit){
 if(pending.value||profile.value.run)return
 pending.value=true
 try{profile.value=await host.edit(e);warning.value=host.warning??''}
 catch(err){warning.value=err instanceof Error?err.message:'Не удалось сохранить'}
 finally{pending.value=false}
}
return {record,due,invest}
}
