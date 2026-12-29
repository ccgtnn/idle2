import {emptyCampaign,scenarios,scenarioIds,medalFor,unlocked,scenarioProgress,type CampaignState,type ScenarioId,type Run} from './campaign'
import {decodeSave,encodeSave,saveLimit} from './save'
import {obj,exact,keys,int,one} from './save-checks'
import type {snapshotSlot,SnapshotStatus} from '../../core/browser-snapshot'
import type {SaveView} from './session-save'
export const campaignKey='idle2.fellaria.campaign'
export function encodeCampaign(state:CampaignState){
 const {run,records}=state
 return JSON.stringify({kind:'fellaria-campaign',version:1,records,run:run?{id:run.id,result:run.result,data:JSON.parse(encodeSave(run.data.farm,run.data.prefs))}:null})
}
export function decodeCampaign(text:string):{ok:true,state:CampaignState}|{ok:false,reason:'invalid'|'future'}{
 const invalid={ok:false,reason:'invalid'} as const
 if(typeof text!=='string'||text.length>saveLimit)return invalid
 try{
  const v:unknown=JSON.parse(text)
  if(!obj(v)||v.kind!=='fellaria-campaign'||!int(v.version,1))return invalid
  if(v.version>1)return {ok:false,reason:'future'}
  if(!exact(v,['kind','version','records','run'])||!obj(v.records)||!keys(v.records,scenarioIds))return invalid
  const state=emptyCampaign()
  for(const id of scenarioIds){
   if(!Object.hasOwn(v.records,id))continue
   const r=v.records[id]
   if(!unlocked(state,id)||!obj(r)||!exact(r,['medal','tick'])||!int(r.tick,1,scenarios[id].limit)||r.medal!==medalFor(id,r.tick))return invalid
   state.records[id]={tick:r.tick,medal:medalFor(id,r.tick)}
  }
  if(v.run===null)return {ok:true,state}
  const r=v.run
  if(!obj(r)||!exact(r,['id','data','result'])||!one(r.id,scenarioIds))return invalid
  const id=r.id as ScenarioId
  if(!unlocked(state,id))return invalid
  const decoded=decodeSave(JSON.stringify(r.data))
  if(!decoded.ok)return decoded.reason==='future'?{ok:false,reason:'future'}:invalid
  const f=decoded.data.farm,done=scenarioProgress(id,f).done
  if(f.special!==undefined||f.breeding!==undefined||f.apiary!==undefined||f.tick>scenarios[id].limit)return invalid
  if(r.result===null){
   if(done||f.tick>=scenarios[id].limit||f.campaign!==(id==='market'))return invalid
   state.run={id,data:decoded.data,result:null}
  }else{
   const result=r.result
   if(!obj(result)||result.tick!==f.tick||!int(result.tick,1,scenarios[id].limit)||f.campaign)return invalid
   if(result.kind==='won'){
    if(!exact(result,['kind','tick','medal'])||!done||result.medal!==medalFor(id,f.tick)||!state.records[id]||state.records[id]!.tick>f.tick)return invalid
   }else if(!exact(result,['kind','tick'])||result.kind==='timeout'&&(done||f.tick!==scenarios[id].limit)||result.kind==='lost'&&id!=='market'||!one(result.kind,['timeout','lost']))return invalid
   state.run={id,data:decoded.data,result:result as Run['result']}
  }
  return {ok:true,state}
 }catch{return invalid}
}
export function campaignSession(slot:ReturnType<typeof snapshotSlot>){
 const raw=slot.read(),loaded=raw===null?null:decodeCampaign(raw),bad=loaded&&!loaded.ok?loaded.reason:null
 if(bad)slot.protect()
 const restored=loaded?.ok?loaded.state:emptyCampaign()
 const view:SaveView={status:slot.status(),backupReady:!!slot.backup(),problem:bad==='future'?'Кампания из более новой версии защищена.':bad==='invalid'?'Повреждённая копия кампании защищена. Импортируй резерв.':slot.status()==='unavailable'?'Сохранение недоступно. Экспортируй кампанию.':''}
 function statusInfo(status:SnapshotStatus){
  view.status=status
  if(status==='conflict')view.problem='Кампания изменена в другой вкладке. Экспортируй этот прогресс.'
  else if(status==='unavailable')view.problem='Сохранение недоступно. Экспортируй кампанию.'
  else if(status==='saved')view.problem=''
  return {...view}
 }
 function persist(state:CampaignState,recover=false){
  recover=recover&&bad==='invalid'&&view.status==='protected'
  if(view.status==='conflict'||view.status==='unavailable'||view.status==='protected'&&!recover)return {...view}
  const text=encodeCampaign(state)
  if(text.length>saveLimit||text!==slot.read()&&!decodeCampaign(text).ok){view.problem='Снимок кампании не прошёл проверку. Предыдущая копия сохранена.';return {...view}}
  statusInfo(slot.write(text,recover));view.backupReady=!!slot.backup();return {...view}
 }
 function load(text:string|null){
  const decoded=text===null?null:decodeCampaign(text)
  if(!decoded?.ok){view.problem='Это не подходящее сохранение кампании. Текущий прогресс не изменён.';return null}
  return decoded.state
 }
 return {restored,view:()=>({...view}),statusInfo,persist,load,backup:slot.backup}
}
