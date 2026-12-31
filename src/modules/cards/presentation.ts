import type {Battle,BattleEvent,Catalog,Target} from './model'
import {heroPowers} from './hero'
export const targetKey=(t:Target)=>t.kind==='hero'?'hero-'+t.side:t.kind==='unit'?'unit-'+t.side+'-'+t.slot:'row-'+t.side+'-'+t.row
export const actor=(side:0|1)=>side===0?'Вы':'Орден'
export function targetName(c:Catalog,b:Battle,t:Target|undefined){
 if(!t)return 'цель'
 if(t.kind==='hero')return t.side===0?'ваш герой':'герой ордена'
 if(t.kind==='row')return 'ряд '+(t.row+1)
 const id=b.sides[t.side].board[t.slot]?.card
 return id?c[id]?.name??'существо':'существо'
}
export function eventText(c:Catalog,before:Battle,after:Battle,e:BattleEvent):string{
 const name=e.card?c[e.card]?.name??'Карта':'Карта'
 const target=targetName(c,before,e.target)==='существо'?targetName(c,after,e.target):targetName(c,before,e.target)
 switch(e.type){
  case 'weaken':return name+' · −'+e.amount+' атака'
  case 'ward':return name+' получает оберег'
  case 'wardBreak':return target+' · оберег поглотил '+e.amount+' урона'
  case 'restoreMana':return actor(e.side)+' · восстановлено '+e.amount+' маны'
  case 'poison':return name+' · яд +'+(e.amount??0)
  case 'poisonTick':return name+' · срабатывает яд '+(e.amount??0)
  case 'handBuff':return actor(e.side)+' · усиление '+(e.count??0)+' карт в руке (+'+(e.amount??0)+'/+'+(e.healthGain??0)+')'
  case 'sacrifice':return actor(e.side)+': жертва — '+name
  case 'mulligan':return e.amount?'Стартовая рука · заменено '+e.amount:'Стартовая рука оставлена без изменений'
  case 'heroPower':return actor(e.side)+': '+(e.power?heroPowers[e.power].name:'Способность')+' — '+target
  case 'heal':return target+' · +'+(e.amount??0)+' HP'
  case 'heroAttack':return actor(e.side)+' · атака героя — '+target
  case 'weaponBreak':return actor(e.side)+' · оружие разрушено'
  case 'play':return actor(e.side)+': '+(e.side===1&&e.card&&c[e.card]?.type==='secret'?'Скрытая карта':name)
  case 'secretArmed':return e.side===0?'Установлен секрет: '+name:'Орден устанавливает секрет'
  case 'secretReveal':return 'Секрет '+(e.side===0?'игрока':'ордена')+' раскрыт: '+name
  case 'attack':return name+' атакует — '+target
  case 'damage':return target+' · −'+((e.amount??0)-(e.absorbed??0))+' HP'+(e.absorbed?' · броня −'+e.absorbed:'')
  case 'freeze':return name+' заморожен'
  case 'summon':return 'Призыв: '+name
  case 'death':return name+' погибает'
  case 'draw':return e.side===0?'В руке: '+name:'Орден берёт карту'
  case 'turn':return e.side===0?'Ваш ход':'Ход ордена'
  case 'move':return name+' · перемещение в ряд '+(e.target?.kind==='unit'?Math.floor(e.target.slot/4)+1:'')
  case 'bounce':return name+' возвращается в руку'
  case 'buff':return (e.card?name:target)+' · '+(e.amount?'+'+e.amount+' атака':'')+(e.healthGain?(e.amount?' · ':'')+'+'+e.healthGain+' HP':'')
  case 'armorLoss':return target+' · броня разрушена (−'+e.amount+')'
  case 'armor':return target+' · +'+e.amount+' брони'
  case 'copy':return e.side===0?'Скопировано в руку: '+name:'Орден копирует карту'
  case 'weaponBuff':return name+' · +'+(e.amount??0)+' атака / +'+(e.durabilityGain??0)+' прочность'
  case 'equip':return actor(e.side)+': экипировано «'+name+'»'
  case 'mana':return actor(e.side)+' · +'+e.amount+' к максимуму маны'
  case 'extraAttack':return name+' получает ещё одну атаку'
  case 'end':return 'Бой завершён'
 }
}
export type GestureKind='card'|'unit'
/** Horizontal hand movement is reserved for native scrolling. All other drags use the grid. */
export function gestureDirection(kind:GestureKind,dx:number,dy:number):'pending'|'scroll'|'drag'{
 if(Math.hypot(dx,dy)<9)return 'pending'
 return kind==='card'&&Math.abs(dx)>Math.abs(dy)*1.4?'scroll':'drag'
}
