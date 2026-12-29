import {pool} from '../../core/cast'
import type {Card,Catalog,UnitCard,SpellCard} from './model'
const legend=(hero:NonNullable<Card['hero']>,card:Omit<UnitCard,'id'|'name'|'art'|'rarity'|'type'|'hero'|'unlockAt'>):UnitCard=>({
 id:hero,name:pool[hero].name,art:hero,rarity:'legendary',type:'unit',hero,unlockAt:0,...card
})
const iceUnit=(id:string,name:string,unlockAt:number,card:Omit<UnitCard,'id'|'name'|'art'|'rarity'|'type'|'hero'|'unlockAt'|'school'>):UnitCard=>({
 id,name,art:id,type:'unit',rarity:'rare',hero:'ssr46',unlockAt,school:'ice',...card
})
const iceSpell=(id:string,name:string,unlockAt:number,card:Omit<SpellCard,'id'|'name'|'art'|'rarity'|'type'|'hero'|'unlockAt'|'school'>):SpellCard=>({
 id,name,art:id,type:'spell',rarity:'rare',hero:'ssr46',unlockAt,school:'ice',...card
})
export const cards:readonly Card[]=[
 legend('ssr46',{mana:4,attack:3,health:4,school:'ice',aim:'enemyUnit',text:'При выходе замораживает врага. В конце вашего хода, если есть замороженный враг, призывает элементаля льда 1/1.',abilities:[{on:'deploy',effect:{kind:'freeze'}},{on:'turnEnd',effect:{kind:'summonIfFrozen',card:'ice-elemental'}}]}),
 iceSpell('ice-bead','Ледяная бусина',1,{mana:1,aim:'enemyUnit',text:'Замораживает существо. Если оно уже заморожено, наносит 3 урона вместо этого.',effect:{kind:'freezeOrDamage',amount:3}}),
 iceSpell('ice-crack','Ледяной разлом',2,{mana:2,aim:'enemyUnit',text:'Наносит 2 урона существу. Если оно заморожено — 5.',effect:{kind:'damage',amount:2,frozenAmount:5}}),
 iceUnit('frost-fox','Лисёнок инея',3,{mana:2,attack:2,health:2,aim:'enemyUnit',text:'При выходе замораживает выбранного врага.',abilities:[{on:'deploy',effect:{kind:'freeze'}}]}),
 iceUnit('frost-guard','Ледяной страж',4,{mana:3,attack:2,health:4,taunt:true,text:'Провокация. Замораживает существ, которым наносит урон в бою.',abilities:[{on:'damageDealt',effect:{kind:'freeze'}}]}),
 iceSpell('white-night','Белая ночь',5,{mana:5,aim:'enemyRow',text:'Наносит 2 урона всем врагам в выбранном ряду и замораживает выживших.',effect:{kind:'rowFreeze',amount:2}}),
 iceUnit('frost-lord','Владыка льда',6,{mana:6,attack:5,health:6,aim:'enemyCharacter',text:'При выходе наносит 3 урона врагу. Если выбрано замороженное существо, также наносит 3 урона его соседям в ряду.',abilities:[{on:'deploy',effect:{kind:'damage',amount:3,neighbors:true}}]}),
 legend('tiger',{mana:4,attack:4,health:3,rush:true,text:'Натиск: сразу атакует существ. После убийства получает +1 к атаке.',abilities:[{on:'kill',effect:{kind:'buffAttack',amount:1}}]}),
 legend('ssr09',{mana:4,attack:3,health:4,text:'При атаке существа получает +2 к атаке до конца хода.',abilities:[{on:'attackUnit',effect:{kind:'buffAttack',amount:2,temporary:true}}]}),
 legend('cel',{mana:5,attack:3,health:5,aim:'enemyUnit',text:'При выходе возвращает выбранное вражеское существо в руку владельца.',abilities:[{on:'deploy',effect:{kind:'bounce'}}]}),
 legend('ssr23',{mana:3,attack:2,health:4,text:'При выходе увеличивает максимум маны на 1 (до 10).',abilities:[{on:'deploy',effect:{kind:'increaseMana',amount:1}}]}),
 legend('ssr44',{mana:6,attack:5,health:5,aim:'enemyCharacter',text:'При выходе наносит 3 урона врагу. После вашего огненного заклинания наносит 1 урон всем врагам.',abilities:[{on:'deploy',effect:{kind:'damage',amount:3}},{on:'spellPlayed',effect:{kind:'fireSweep',amount:1}}]}),
 legend('ssr45',{mana:6,attack:4,health:5,text:'При выходе воскрешает случайное погибшее союзное существо без эффекта выхода.',abilities:[{on:'deploy',effect:{kind:'revive'}}]}),
 {id:'ice-elemental',name:'Элементаль льда',art:'frost-fox',rarity:'common',type:'unit',mana:1,attack:1,health:1,text:'Призванное существо.',token:true,abilities:[]},
 {id:'cultist',name:'Послушник ордена',art:'cultist',rarity:'common',type:'unit',mana:1,attack:1,health:2,text:'Слуга тайного ордена.',abilities:[]},
 {id:'cultist-guard',name:'Страж скверны',art:'cultist',rarity:'rare',type:'unit',mana:3,attack:2,health:4,armor:1,taunt:true,text:'Провокация. 1 броня.',abilities:[]}
]
export const catalog:Catalog=Object.freeze(Object.fromEntries(cards.map(c=>[c.id,c])))
