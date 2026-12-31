// The third SR star completes across all heroines, plus six fifth-star SSR sidegrades.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const onyx=set('ssr45','shadow'),renata=set('ssr30','nature')
const flora=set('ssr23','nature'),beata=set('ssr25','nature')
const greta=set('ssr33','steel'),iva=set('ssr27','nature')
const sevra=set('sr02','nature'),rivena=set('sr04','steel'),yasna=set('sr08','nature')
const melissa=set('sr09','nature'),tasya=set('sr10','shadow'),niveya=set('sr11','water')
const revive=(maxMana:number,count=1):Effect=>({kind:'revive',maxMana,count})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const ramp:Effect={kind:'increaseMana',amount:1}

export const v23Cards:readonly Card[]=[
 // Resurrection is bounded by the grave, vacant slots and mana cost; no deploy replay.
 onyx.spell('raven-crypt','Воронья крипта',5,{mana:5,text:'Воскрешает до двух случайных союзников за 3 маны или дешевле. Без эффектов выхода.',effect:revive(3,2)}),
 renata.unit('dawn-spirit','Дух рассвета',5,{mana:5,attack:3,health:3,text:'При выходе воскрешает случайного союзника за 3 маны или дешевле. Без его эффекта выхода.',abilities:[{on:'deploy',effect:revive(3)}]}),
 // Nature: useful early, a growing payoff at high maximum mana.
 flora.unit('awakening-oak','Древо пробуждения',5,{mana:5,attack:3,health:5,text:'При выходе призывает росток 1/2. При 10 макс. маны даёт другим союзным существам +1/+1.',abilities:[{on:'deploy',effect:sequence({kind:'summon',card:'spring-sprout',count:1},{kind:'buffStats',scope:'otherAllies',attack:1,health:1,minMana:10})}]}),
 beata.unit('sun-bee','Солнечная пчела',5,{mana:4,attack:3,health:3,text:'При выходе: +1 к максимуму маны (до 10) и лечение героя на 2.',abilities:[{on:'deploy',effect:sequence(ramp,healHero(2))}]}),
 // Armor: keeps defensive resources intact and offers a targeted ward alternative.
 greta.unit('steel-ram','Стальной таран',5,{mana:5,attack:3,health:4,armor:2,tribe:'mech',aim:'enemyUnit',text:'Механизм. 2 брони. При выходе: 2 урона врагу, +1 за каждые 2 брони вашего героя (до 5).',abilities:[{on:'deploy',effect:{kind:'armorDamage',scope:'target',base:2,step:2,cap:5}}]}),
 iva.spell('jade-seal','Нефритовая печать',5,{mana:3,aim:'allyUnit',text:'Даёт союзному существу оберег и вашему герою 3 брони.',effect:sequence({kind:'grantWard',scope:'target'},armor(3))}),
 // SR alternatives: row synergy, counter-armor, revival, hand support, secret and freeze.
 sevra.spell('hunting-horn','Охотничий рог',3,{mana:3,aim:'allyUnit',text:'Даёт всем союзным существам в выбранном ряду +1/+1.',effect:{kind:'buffStats',scope:'targetRow',attack:1,health:1}}),
 rivena.spell('polar-magnet','Полярный магнит',3,{mana:3,aim:'enemyRow',text:'Снимает броню с существ вражеского ряда, затем наносит им 1 урон.',effect:sequence({kind:'stripArmor',scope:'row'},{kind:'damageGroup',scope:'row',amount:1})}),
 yasna.unit('field-medic','Полевой лекарь',3,{mana:4,attack:2,health:4,text:'При выходе воскрешает случайного союзника за 2 маны или дешевле. Без его эффекта выхода.',abilities:[{on:'deploy',effect:revive(2)}]}),
 melissa.spell('honeycomb-frame','Медовые соты',3,{mana:2,text:'Лечит героя на 2. Даёт всем существам в вашей руке +0/+1.',effect:sequence(healHero(2),{kind:'buffHand',scope:'allUnits',health:1})}),
 tasya.secret('shadow-veil','Теневая завеса',3,{mana:2,trigger:'enemySpellPlayed',text:'Секрет: после заклинания врага наносит его герою 2 урона и берёт карту.',effect:sequence({kind:'damageGroup',scope:'enemyHero',amount:2},{kind:'draw',count:1})}),
 niveya.unit('spring-turtle','Родниковая черепаха',3,{mana:3,attack:1,health:4,taunt:true,aim:'enemyUnit',text:'Провокация. При выходе замораживает выбранного врага.',abilities:[{on:'deploy',effect:{kind:'freeze'}}]}),
]
