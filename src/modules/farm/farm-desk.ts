import type {snapshotSlot} from '../../core/browser-snapshot'
import {saveSession} from './session-save'
import {campaignSession,encodeCampaign} from './campaign-save'
import {startScenario,settleScenario,unlocked,type ScenarioId} from './campaign'
import type {SaveData,FarmPreferences} from './save'
import type {Farm} from './farm-state'

// One live field, two separate persistence owners. The inactive free farm remains
// in memory even if the browser has denied storage. Never send scenario funds to it.
export function farmDesk(freeSlot:ReturnType<typeof snapshotSlot>,campaignSlot:ReturnType<typeof snapshotSlot>){
 const free=saveSession(freeSlot),campaign=campaignSession(campaignSlot)
 let freeData=free.restored,progress=campaign.restored,active=false
 const state=()=>({...progress})
 function persist(farm:Farm,prefs:FarmPreferences,recover=false){
  const data={farm,prefs}
  if(active&&progress.run){progress.run.data=data;return campaign.persist(progress,recover)}
  freeData=data;return free.persist(farm,prefs,recover)
 }
 function enter(id:ScenarioId|null,prefs:FarmPreferences):SaveData|undefined{
  if(id!==null){
   if(!unlocked(progress,id))return
   progress.run=startScenario(id,prefs)
  }
  if(!progress.run||progress.run.result)return
  active=true
  progress.run.data.prefs={...progress.run.data.prefs,muted:prefs.muted,paused:false}
  return progress.run.data
 }
 function leave(){active=false;return freeData}
 function settle(farm:Farm,prefs:FarmPreferences,previousHerd:number){
  if(!active||!progress.run)return null
  progress.run.data={farm,prefs}
  return settleScenario(progress,previousHerd)
 }
 function importCampaign(text:string|null){
  const data=campaign.load(text)
  if(!data)return false
  progress=data;campaign.persist(progress,true);return true
 }
 return {free,campaign,state,active:()=>active,persist,enter,leave,settle,importCampaign,
  campaignExport:()=>encodeCampaign(progress),campaignPersist:()=>campaign.persist(progress),
  view:()=>active?campaign.view():free.view(),
  freeLoad:(text:string|null)=>free.load(text),freeExport:(farm:Farm,prefs:FarmPreferences)=>free.snapshot(farm,prefs)}
}
