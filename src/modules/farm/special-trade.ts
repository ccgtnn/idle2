import {specialOffer,specialPremium,specialState,validSpecial,keepsSpecial,type SpecialId} from './special-orders'
import {shipmentQuote,orderBonus,ship} from './trade'
import {canSpend} from './inventory'
import type {Farm} from './farm-state'

export function pinnedReady(s:Farm){
 const id=s.special?.pinned
 return !!id&&!s.trip&&canSpend(s,specialOffer(id).cost)
}
export function specialQuote(s:Farm,id:SpecialId){
 const bonus=orderBonus(s,specialPremium(s,id))
 return {bonus,total:shipmentQuote(s,specialOffer(id).cost)+bonus}
}
export function specialError(s:Farm,id:SpecialId){
 if(s.campaign||!validSpecial(id))return 'Заказ недоступен'
 if(s.trip)return 'Повозка в пути'
 const {cost}=specialOffer(id)
 if(!canSpend(s,cost))return 'Не хватает товаров'
 if(s.special?.pinned!==id&&!keepsSpecial(s,cost))return 'Товары в резерве'
 return ''
}
// The ordinal belongs to the offer. A repeated click after return cannot book another trip.
export function sendSpecial(s:Farm,id:SpecialId,ordinal:number){
 const error=specialError(s,id)
 if(error)return error
 if(ordinal!==(s.special?.done[id]??0)+1)return 'Заказ уже выполнен'
 const {total}=specialQuote(s,id),result=ship(s,specialOffer(id).cost)
 if(result)return result
 const state=specialState(s)
 s.payment=total
 state.shipping={id,cartLevel:s.levels.cart}
 if(state.pinned===id)state.pinned=null
 return ''
}
