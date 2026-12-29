import {pool} from '../../core/cast'
import type {Hero} from '../../core/cast'
import type {Catalog,HeroStars,Card} from './model'
export const rarityFor=(id:Hero)=>({SSR:'legendary',SR:'epic',R:'rare'} as const)[pool[id].rank]
export const starCap=(id:Hero)=>({SSR:18,SR:4,R:3} as const)[pool[id].rank]
export function ownedSets(catalog:Catalog,roster:readonly HeroStars[]){
 const stars=new Map<Hero,number>()
 for(const h of roster)if(pool[h.id]&&Number.isFinite(h.stars)&&h.stars>=1)
  stars.set(h.id,Math.max(stars.get(h.id)??0,Math.min(starCap(h.id),Math.floor(h.stars))))
 return [...stars].flatMap(([id,level])=>{
  const entries=Object.values(catalog).filter(c=>c.hero===id).sort((a,b)=>(a.unlockAt??0)-(b.unlockAt??0))
  const hero=entries.find(c=>c.unlockAt===0)
  return hero?[{id,name:pool[id].name,stars:level,cap:starCap(id),hero,entries:entries.map(card=>({card,unlocked:(card.unlockAt??0)<=level})),unlocked:entries.filter(c=>(c.unlockAt??0)<=level).length}]:[]
 })
}
export const availableCards=(catalog:Catalog,roster:readonly HeroStars[]):Card[]=>ownedSets(catalog,roster).flatMap(s=>s.entries.filter(e=>e.unlocked).map(e=>e.card))
export function validateDeck(catalog:Catalog,roster:readonly HeroStars[],ids:readonly string[]){
 const available=new Set(availableCards(catalog,roster).map(c=>c.id)),counts=new Map<string,number>()
 for(const id of ids){
  if(!available.has(id))return 'Карта не открыта'
  counts.set(id,(counts.get(id)??0)+1)
  if(counts.get(id)!>(catalog[id].rarity==='legendary'?1:2))return 'Лимит копий'
 }
 return null
}
