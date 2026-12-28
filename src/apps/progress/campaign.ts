import type { Input } from '../../modules/battle'
import type { Wallet } from '../../modules/inventory/wallet'
import type { Party } from './recruit'
export type CampaignReceipt = {
  type:'campaign';version:1;stage:number;at:number;input:Input;amounts:Wallet
}
export type CampaignState={party?:Party,wallet:Wallet,campaignStage?:number,maxReachedChapter:number}
export type CampaignWin=(s:CampaignState,stage:number,input:Input,at:number)=>CampaignReceipt
export const campaignKey=(stage:number)=>'campaign/1/'+stage

// Receipts use one permanent, consecutive stage number across all chapters.
export const chapterSize=20
export const chapterCount=10
export const lastCampaignStage=chapterCount*chapterSize
export const chapterOf=(n:number)=>1+Math.floor((n-1)/chapterSize)
export const withinChapter=(n:number)=>1+(n-1)%chapterSize

export type Destination='coast'|'mountains'
export type Journey={campaignStage?:number,destination?:Destination}
export type RouteReceipt={type:'route',destination:Destination}
export const routeKey=(destination:Destination)=>'route/1/'+destination
export function chooseDestination(state:Journey,destination:Destination):RouteReceipt {
  if(state.campaignStage!==lastCampaignStage || state.destination!==undefined ||
     (destination!=='coast' && destination!=='mountains'))throw Error('Путь недоступен')
  state.destination=destination
  return {type:'route',destination}
}
