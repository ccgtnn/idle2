import {rarityFor} from './collection'
import {pool} from '../../core/cast'
import type {Card,Effect,School,SecretCard,SpellCard,UnitCard,WeaponCard} from './model'
type Owner=NonNullable<Card['hero']>
type Common='id'|'name'|'art'|'rarity'|'hero'|'unlockAt'|'type'|'school'
export function set(hero:Owner,school:School){
 const base=(id:string,name:string,unlockAt:number)=>({id,name,art:id,hero,school,unlockAt,rarity:unlockAt>=4?'epic' as const:'rare' as const})
 return {
  unit:(id:string,name:string,star:number,card:Omit<UnitCard,Common>):UnitCard=>({...base(id,name,star),type:'unit',...card}),
  spell:(id:string,name:string,star:number,card:Omit<SpellCard,Common>):SpellCard=>({...base(id,name,star),type:'spell',...card}),
  secret:(id:string,name:string,star:number,card:Omit<SecretCard,Common>):SecretCard=>({...base(id,name,star),type:'secret',...card}),
  weapon:(id:string,name:string,star:number,card:Omit<WeaponCard,Common>):WeaponCard=>({...base(id,name,star),type:'weapon',...card})
 }
}
export const heroCard=(hero:Owner,card:Omit<UnitCard,'id'|'name'|'art'|'rarity'|'type'|'hero'|'unlockAt'>):UnitCard=>({
 id:hero,name:pool[hero].name,art:hero,rarity:rarityFor(hero),type:'unit',hero,unlockAt:0,...card
})
export const legend=heroCard
export const unique=(then:Effect):Effect=>({kind:'ifUnique',then})
export const sequence=(...effects:Effect[]):Effect=>({kind:'sequence',effects})
