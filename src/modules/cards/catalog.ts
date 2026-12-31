import {v30Cards} from './hero-sets-v30'
import {v29Cards} from './hero-sets-v29'
import {v28Cards} from './hero-sets-v28'
import {v27Cards} from './hero-sets-v27'
import {v26Cards} from './hero-sets-v26'
import {v25Cards} from './hero-sets-v25'
import {v24Cards} from './hero-sets-v24'
import {v23Cards} from './hero-sets-v23'
import {v22Cards} from './hero-sets-v22'
import {v21Cards} from './hero-sets-v21'
import {v20Cards} from './hero-sets-v20'
import {v17Cards,v17Tokens} from './hero-sets-v17'
import {v16Cards,v16Tokens} from './hero-sets-v16'
import {v15Cards,v15Tokens} from './hero-sets-v15'
import {earlyCards,earlyTokens} from './early-sets'
import {orderCards} from './order-cards'
import {legend} from './card-builders'
import {v12Legends,v12Cards,v12Tokens} from './hero-sets-v12'
import {v08Legends,v08Cards,v08Tokens} from './hero-sets-v08'
import {heroSetCards,mokkaSecrets} from './hero-sets'
import type {Card,Catalog,UnitCard,SpellCard} from './model'
const iceUnit=(id:string,name:string,unlockAt:number,card:Omit<UnitCard,'id'|'name'|'art'|'rarity'|'type'|'hero'|'unlockAt'|'school'>):UnitCard=>({
 id,name,art:id,type:'unit',rarity:'rare',hero:'ssr46',unlockAt,school:'ice',...card
})
const iceSpell=(id:string,name:string,unlockAt:number,card:Omit<SpellCard,'id'|'name'|'art'|'rarity'|'type'|'hero'|'unlockAt'|'school'>):SpellCard=>({
 id,name,art:id,type:'spell',rarity:'rare',hero:'ssr46',unlockAt,school:'ice',...card
})
export const cards:readonly Card[]=[
 legend('ssr46',{mana:6,attack:4,health:6,school:'ice',aim:'enemyRow',text:'При выходе: 1 урон и заморозка вражеского ряда. В конце хода при замороженном враге призывает двух элементалей 1/1.',abilities:[{on:'deploy',effect:{kind:'rowFreeze',amount:1}},{on:'turnEnd',effect:{kind:'summonIfFrozen',card:'ice-elemental',count:2}}]}),
 iceSpell('ice-bead','Ледяная бусина',1,{mana:1,aim:'enemyUnit',text:'Замораживает существо. Если оно уже заморожено, наносит 3 урона вместо этого.',effect:{kind:'freezeOrDamage',amount:3}}),
 iceSpell('ice-crack','Ледяной разлом',2,{mana:2,aim:'enemyUnit',text:'Наносит 2 урона существу. Если оно заморожено — 5.',effect:{kind:'damage',amount:2,frozenAmount:5}}),
 iceUnit('frost-fox','Лисёнок инея',3,{mana:2,attack:2,health:2,aim:'enemyUnit',text:'При выходе замораживает выбранного врага.',abilities:[{on:'deploy',effect:{kind:'freeze'}}]}),
 iceUnit('frost-guard','Ледяной страж',4,{mana:3,attack:2,health:4,taunt:true,text:'Провокация. Замораживает существ, которым наносит урон в бою.',abilities:[{on:'damageDealt',effect:{kind:'freeze'}}]}),
 iceSpell('white-night','Белая ночь',5,{mana:5,aim:'enemyRow',text:'Наносит 2 урона всем врагам в выбранном ряду и замораживает выживших.',effect:{kind:'rowFreeze',amount:2}}),
 iceUnit('frost-lord','Владыка льда',6,{mana:6,attack:5,health:6,aim:'enemyCharacter',text:'При выходе наносит 3 урона врагу. Если выбрано замороженное существо, также наносит 3 урона его соседям в ряду.',abilities:[{on:'deploy',effect:{kind:'damage',amount:3,neighbors:true}}]}),
 legend('tiger',{mana:6,attack:5,health:6,school:'steel',rush:true,text:'Натиск. Первое убийство в ваш ход даёт +2 к атаке и ещё одну атаку по существу.',abilities:[{on:'kill',effect:{kind:'hunt',amount:2}}]}),
 legend('ssr09',{mana:6,attack:4,health:6,school:'water',rush:true,text:'Натиск. Атакуя существо, получает +2 к атаке до конца хода. После убийства: 2 брони и добор карты.',abilities:[{on:'attackUnit',effect:{kind:'buffAttack',amount:2,temporary:true}},{on:'kill',effect:{kind:'buffStats',scope:'source',armor:2}},{on:'kill',effect:{kind:'draw',count:1}}]}),
 legend('cel',{mana:7,attack:4,health:6,school:'arcane',aim:'enemyUnit',text:'При выходе копирует врага себе и возвращает владельцу. В конце хода копирует случайную карту из руки врага.',abilities:[{on:'deploy',effect:{kind:'copyCard',from:'target'}},{on:'deploy',effect:{kind:'bounce'}},{on:'turnEnd',effect:{kind:'copyCard',from:'enemyHand'}}]}),
 legend('ssr23',{mana:6,attack:4,health:6,school:'nature',text:'При выходе: +1 к максимуму маны, два ростка 1/2. При 10 макс. маны в конце хода даёт другим союзным существам +1/+1.',abilities:[{on:'deploy',effect:{kind:'increaseMana',amount:1}},{on:'deploy',effect:{kind:'summon',card:'spring-sprout',count:2}},{on:'turnEnd',effect:{kind:'buffStats',scope:'otherAllies',attack:1,health:1,minMana:10}}]}),
 legend('ssr44',{mana:7,attack:6,health:6,school:'fire',text:'При выходе наносит 2 урона всем вражеским существам. После вашего огненного заклинания наносит 1 урон всем врагам.',abilities:[{on:'deploy',effect:{kind:'damageGroup',scope:'enemyUnits',amount:2}},{on:'spellPlayed',effect:{kind:'fireSweep',amount:1}}]}),
 legend('ssr45',{mana:8,attack:5,health:6,school:'shadow',text:'При выходе воскрешает двух случайных союзников. В конце хода воскрешает одного за 3 маны или дешевле. Без эффектов выхода.',abilities:[{on:'deploy',effect:{kind:'revive',count:2}},{on:'turnEnd',effect:{kind:'revive',maxMana:3}}]}),
 legend('ssr35',{mana:7,attack:4,health:6,school:'ice',text:'При выходе замораживает всех вражеских существ. В конце вашего хода наносит 2 урона замороженным врагам.',abilities:[{on:'deploy',effect:{kind:'damageGroup',scope:'enemyUnits',amount:0,freeze:true}},{on:'turnEnd',effect:{kind:'damageGroup',scope:'enemyUnits',amount:2,frozenOnly:true}}]}),
 legend('ssr48',{mana:7,attack:5,health:6,school:'fire',text:'При выходе: разрушает броню всех существ врага и наносит им 2 урона. После вашего огненного заклинания: 2 урона случайному существу врага.',abilities:[{on:'deploy',effect:{kind:'stripArmor',scope:'enemyUnits'}},{on:'deploy',effect:{kind:'damageGroup',scope:'enemyUnits',amount:2}},{on:'spellPlayed',school:'fire',effect:{kind:'randomDamage',amount:2}}]}),
 legend('ssr38',{mana:7,attack:4,health:5,school:'arcane',text:'При выходе копирует до двух карт из руки врага. После розыгрыша вами копии: +1/+1 и добор карты.',abilities:[{on:'deploy',effect:{kind:'copyCard',from:'enemyHand',count:2}},{on:'copiedPlayed',effect:{kind:'buffStats',scope:'source',attack:1,health:1}},{on:'copiedPlayed',effect:{kind:'draw',count:1}}]}),
 legend('ssr42',{mana:6,attack:4,health:6,school:'shadow',tribe:'cultist',text:'Культист. При выходе призывает двух культистов 1/1. В конце хода наносит герою врага 1 урон за каждого погибшего союзного культиста (до 4).',abilities:[{on:'deploy',effect:{kind:'summon',card:'cultist-echo',count:2}},{on:'turnEnd',effect:{kind:'cultistDamage',scope:'hero',base:0,step:1,cap:4}}]}),
 legend('ssr34',{mana:6,attack:4,health:5,school:'nature',text:'При выходе устанавливает до двух разных случайных секретов Мокки. После срабатывания вашего секрета получает +1/+1.',abilities:[{on:'deploy',effect:{kind:'armSecrets',cards:mokkaSecrets,count:2}},{on:'secretRevealed',effect:{kind:'buffStats',scope:'source',attack:1,health:1}}]}),
 legend('ssr26',{mana:7,attack:4,health:7,school:'nature',text:'При выходе лечит вашего героя на 4. Если исходная колода без повторов — ещё на 8 и даёт 4 брони.',abilities:[{on:'deploy',effect:{kind:'heal',hero:true,amount:4}},{on:'deploy',effect:{kind:'ifUnique',then:{kind:'sequence',effects:[{kind:'heal',hero:true,amount:8},{kind:'buffStats',scope:'hero',armor:4}]}}}]}),
 ...v08Legends,
 ...v12Legends,
 ...heroSetCards,
 ...v08Cards,
 ...v08Tokens,
 ...v12Cards,
 ...v12Tokens,
 ...orderCards,
 ...v15Cards,
 ...v15Tokens,
 ...v16Cards,
 ...v16Tokens,
 ...v17Cards,
 ...v17Tokens,
 ...earlyCards,
 ...earlyTokens,
 ...v20Cards,
 ...v21Cards,
 ...v22Cards,
 ...v23Cards,
 ...v24Cards,
 ...v25Cards,
 ...v26Cards,
 ...v27Cards,
 ...v28Cards,
 ...v29Cards,
 ...v30Cards,
 {id:'cultist-echo',name:'Эхо культа',art:'echo-rite',rarity:'common',type:'unit',school:'shadow',mana:1,attack:1,health:1,tribe:'cultist',text:'Культист. Призванное существо.',token:true,abilities:[]},
 {id:'forest-decoy',name:'Лесная приманка',art:'false-trail',rarity:'common',type:'unit',school:'nature',mana:1,attack:1,health:2,taunt:true,text:'Провокация. Призванное существо.',token:true,abilities:[]},
 {id:'spring-sprout',name:'Росток',art:'life-seed',rarity:'common',type:'unit',school:'nature',mana:1,attack:1,health:2,text:'Призванное существо.',token:true,abilities:[]},
 {id:'ravenling',name:'Воронёнок',art:'shadow-raven',rarity:'common',type:'unit',school:'shadow',mana:1,attack:1,health:1,text:'Призванное существо.',token:true,abilities:[]},
 {id:'ice-elemental',name:'Элементаль льда',art:'frost-fox',rarity:'common',type:'unit',mana:1,attack:1,health:1,text:'Призванное существо.',token:true,abilities:[]},
 {id:'cultist',name:'Послушник ордена',art:'cultist',rarity:'common',type:'unit',mana:1,attack:1,health:2,tribe:'cultist',text:'Культист. Слуга тайного ордена.',abilities:[]},
 {id:'cultist-guard',name:'Страж скверны',art:'cultist',rarity:'rare',type:'unit',mana:3,attack:2,health:4,armor:1,taunt:true,tribe:'cultist',text:'Культист. Провокация. 1 броня.',abilities:[]}
]
export const catalog:Catalog=Object.freeze(Object.fromEntries(cards.map(c=>[c.id,c])))
