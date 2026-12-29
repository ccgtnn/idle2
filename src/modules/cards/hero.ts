import type {HeroPowerId,Weapon} from './model'

export interface HeroPower {id:HeroPowerId;name:string;cost:number;kind:'damage'|'heal';amount:number;text:string;art:string}
export const heroPowers:Readonly<Record<HeroPowerId,HeroPower>>={
 mage:{id:'mage',name:'Огненный выстрел',cost:2,kind:'damage',amount:1,text:'Наносит 1 урон вражескому герою или существу. Один раз за ход.',art:'mage'},
 priest:{id:'priest',name:'Свет исцеления',cost:2,kind:'heal',amount:2,text:'Восстанавливает 2 здоровья союзному герою или существу. Один раз за ход.',art:'priest'}
}
export function validWeapon(w:Weapon){
 return !!w.id&&!!w.name&&Number.isSafeInteger(w.attack)&&w.attack>0&&Number.isSafeInteger(w.durability)&&w.durability>0
}
