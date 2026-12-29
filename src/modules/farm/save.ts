import {validAutomation} from './automation'
import {initial,type Farm} from './farm-state'
import {obj,int,bool,exact,allInt,seed,tickMax,type SaveRoot} from './save-checks'
import {validatePasture} from './save-pasture'
import {validateEconomy} from './save-economy'
import {validateApiary} from './save-apiary'
import {validateBreeding} from './save-breeding'
import {validateProgress} from './save-progress'

export const saveKey='idle2.fellaria.farm'
export const saveVersion=7
export const saveLimit=1_000_000
export type FarmPreferences={muted:boolean,wheat:boolean,paused:boolean}
export type SaveData={farm:Farm,prefs:FarmPreferences}
export type LoadResult={ok:true,data:SaveData}|{ok:false,reason:'invalid'|'future'}
const farmKeys=Object.keys(initial())
function validateFarm(v:unknown,version:number):v is Farm{
 if(!obj(v)||!exact(v,[...farmKeys,...(version>=7&&Object.hasOwn(v,'automation')?['automation']:[]),...(version>=4&&Object.hasOwn(v,'breeding')?['breeding']:[]),...(version>=5&&Object.hasOwn(v,'apiary')?['apiary']:[]),...(version>=6&&Object.hasOwn(v,'special')?['special']:[])]))return false
 if(!allInt(v,['money','revenue','water','refill','refillTotal','waterings','payment','routeDelay','trips','trip','tripTotal','harvest','serial','tick','id','guardUntil'],0,tickMax))return false
 if(!['autoSow','irrigation','ovenAuto','millAuto','dairyAuto','campaign','armed'].every(k=>bool(v[k]))||!seed(v.seed))return false
 if(!int(v.tick,0,tickMax)||!int(v.serial,2,tickMax)||!int(v.id,1,tickMax))return false
 if(v.automation!==undefined&&!validAutomation(v.automation))return false
 const root=v as SaveRoot
 return validateApiary(root,version)&&validateEconomy(root,version)&&validatePasture(root,version)&&validateProgress(root)&&validateBreeding(root,version)
}
export function encodeSave(farm:Farm,prefs:FarmPreferences){
 return JSON.stringify({kind:'fellaria-farm',version:saveVersion,farm,prefs})
}
export function decodeSave(text:string):LoadResult{
 if(typeof text!=='string'||text.length>saveLimit)return {ok:false,reason:'invalid'}
 let v:unknown
 try{v=JSON.parse(text)}catch{return {ok:false,reason:'invalid'}}
 if(!obj(v)||v.kind!=='fellaria-farm'||!int(v.version,1))return {ok:false,reason:'invalid'}
 if(v.version>saveVersion)return {ok:false,reason:'future'}
 if(![1,2,3,4,5,6,saveVersion].includes(v.version)||!exact(v,['kind','version','farm','prefs'])||!obj(v.prefs)||!exact(v.prefs,['muted','wheat','paused'])||!Object.values(v.prefs).every(bool))return {ok:false,reason:'invalid'}
 try{
  if(!validateFarm(v.farm,v.version))return {ok:false,reason:'invalid'}
  // JSON loses shared references. Reconnect food reservations to actual grass entries.
  const s=v.farm
  // Expiry and auto-collection consume the front. Keep the relative order of ties.
  if(s.drops.some((d,i)=>i>0&&d.expires<s.drops[i-1].expires))
   s.drops.sort((a,b)=>a.expires-b.expires)
  for(const a of s.animals)if(a.food){
   const id=(a.food as {id?:number}).id
   a.food=s.grass.find(p=>p.id===id)
  }
  return {ok:true,data:{farm:s,prefs:v.prefs as FarmPreferences}}
 }catch{return {ok:false,reason:'invalid'}}
}
