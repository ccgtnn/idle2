import {credit,type Wallet} from '../../modules/inventory/wallet'

// Keep the v1 grant stable for archive replay. Both tabs use the same operation.
export const starterId='starter-v1'
export const starterKey='starter/1'
export const starterItems={ticket_normal:20,gold:11000,xp:16000} as const
export type StarterState={wallet:Wallet,starterClaimed?:true}
export type StarterReceipt={type:'starter',version:1,at:number,amounts:Wallet}

export function claimStarter(s:StarterState,at:number):StarterReceipt {
 if(s.starterClaimed||!Number.isSafeInteger(at)||at<0)throw Error('Стартовый подарок недоступен')
 s.wallet=credit(s.wallet,starterItems)
 s.starterClaimed=true
 return {type:'starter',version:1,at,amounts:{...starterItems}}
}
