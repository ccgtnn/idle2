import type { Input } from '../../modules/battle'
import type { Wallet } from '../../modules/inventory/wallet'
import type { Game } from './settle'
export type CampaignReceipt = {
  type:'campaign';version:1;stage:number;at:number;input:Input;amounts:Wallet
}
export type CampaignWin=(s:Game,stage:number,input:Input,at:number)=>CampaignReceipt
export const campaignKey=(stage:number)=>'campaign/1/'+stage
