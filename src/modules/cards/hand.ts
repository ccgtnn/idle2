import type {Card,Catalog,HandCard} from './model'
/** Battle-local instance enhancements never mutate the shared catalogue. */
export function handView(catalog:Catalog,h:HandCard):Card{
 const card=catalog[h.card]
 if(card.type!=='unit'||!h.attackBonus&&!h.healthBonus)return card
 return {...card,attack:card.attack+(h.attackBonus??0),health:card.health+(h.healthBonus??0)}
}
