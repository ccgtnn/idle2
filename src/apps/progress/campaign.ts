import type {Forge} from './forge'
import type { Input } from '../../modules/battle'
import type { Wallet } from '../../modules/inventory/wallet'
import type { Party } from './recruit'
export type CampaignReceipt = {
  type:'campaign';version:1;stage:number;at:number;input:Input;amounts:Wallet
}
export type CampaignState=Journey&{forge?:Forge,party?:Party,wallet:Wallet,maxReachedChapter:number}
export type CampaignWin=(s:CampaignState,stage:number,input:Input,at:number)=>CampaignReceipt
export const campaignKey=(stage:number)=>'campaign/1/'+stage

// Receipts use one permanent, consecutive stage number across all chapters.
export const chapterSize=20
export const chaptersPerAct=10
export const firstActEnd=chaptersPerAct*chapterSize
export const chapterCount=chaptersPerAct*2
export const lastCampaignStage=chapterCount*chapterSize
export const chapterOf=(n:number)=>1+Math.floor((n-1)/chapterSize)
export const withinChapter=(n:number)=>1+(n-1)%chapterSize

export type Destination='coast'|'mountains'
export type Assault='cables'|'bridge'
export type Choice=Destination|Assault
export type Journey={campaignStage?:number,destination?:Destination,assault?:Assault}
export const assaultStage=lastCampaignStage-5
export type RouteReceipt={type:'route',destination:Choice}
export const routeKey=(destination:Choice)=>'route/1/'+destination
export function chooseDestination(state:Journey,destination:Choice):RouteReceipt {
  if(state.campaignStage===firstActEnd && state.destination===undefined &&
      (destination==='coast'||destination==='mountains'))state.destination=destination
  else if(state.campaignStage===assaultStage && state.destination && state.assault===undefined &&
      (destination==='cables'||destination==='bridge'))state.assault=destination
  else throw Error('Путь недоступен')
  return {type:'route',destination}
}
export function validateJourney({campaignStage=0,destination,assault}:Journey){
  if(destination===undefined ? campaignStage>firstActEnd :
    campaignStage<firstActEnd || !['coast','mountains'].includes(destination))throw Error('Повреждён маршрут похода')
  if(assault===undefined ? campaignStage>assaultStage :
    campaignStage<assaultStage || !['cables','bridge'].includes(assault))throw Error('Повреждён план штурма')
}
export function nextStage({campaignStage=0,destination,assault}:Journey){
  const limit=!destination?firstActEnd:!assault?assaultStage:lastCampaignStage
  return Math.min(limit,campaignStage+1)
}
