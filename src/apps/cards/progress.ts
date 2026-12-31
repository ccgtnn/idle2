import {emptyCampaign,mergeCampaign,normalizeCampaign,type CampaignProgress} from '../../modules/cards/index'
export const progressKey=(demo:boolean)=>'idle2.cards.'+(demo?'preview':'game')+'.campaign.v1'
type Store=Pick<Storage,'getItem'|'setItem'>
export function loadProgress(store:Store,key:string):CampaignProgress{
 try{return normalizeCampaign(JSON.parse(store.getItem(key)??'null'))}catch{return emptyCampaign()}
}
/** Merge monotonically so a replay or a stale tab never deliberately regresses progress. */
export function saveProgress(store:Store,key:string,progress:CampaignProgress):CampaignProgress|null{
 try{
  const merged=mergeCampaign(loadProgress(store,key),progress)
  store.setItem(key,JSON.stringify(merged))
  return merged
 }catch{return null}
}
