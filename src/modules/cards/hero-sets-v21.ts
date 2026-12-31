// Second star expansion. Additional cards are sidegrades, never mandatory
// partners; the main game's existing rank caps and saved collection stay intact.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const iney=set('ssr46','ice'),sol=set('ssr35','ice')
const roxana=set('ssr44','fire'),tessa=set('ssr48','fire')
const mokka=set('ssr34','nature'),viola=set('ssr16','arcane')
const sevra=set('sr02','nature'),rivena=set('sr04','steel'),yasna=set('sr08','nature')
const melissa=set('sr09','nature'),tasya=set('sr10','shadow'),niveya=set('sr11','water')
const draw=(count=1):Effect=>({kind:'draw',count})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const arm=(card:string):Effect=>({kind:'armSecrets',cards:[card],count:1})

export const v21Cards:readonly Card[]=[
 // Ice: a defensive source of elementals, and a precise row finisher.
 iney.unit('glacier-guardian','Страж ледника',7,{mana:5,attack:3,health:5,taunt:true,aim:'enemyUnit',text:'Провокация. При выходе замораживает врага и призывает элементаля 1/1.',abilities:[{on:'deploy',effect:sequence({kind:'freeze'},{kind:'summon',card:'ice-elemental',count:1})}]}),
 sol.spell('glacial-surge','Ледяной прилив',5,{mana:4,aim:'enemyRow',text:'Наносит 2 урона существам вражеского ряда, замороженным — 5.',effect:{kind:'damageGroup',scope:'row',amount:2,frozenAmount:5}}),
 // Fire: delayed board pressure and an answer to armored formations.
 roxana.unit('ash-phoenix','Пепельный феникс',5,{mana:5,attack:4,health:4,text:'При гибели наносит 2 урона всем вражеским существам.',abilities:[{on:'death',effect:{kind:'damageGroup',scope:'enemyUnits',amount:2}}]}),
 tessa.spell('forge-discharge','Кузнечный разряд',5,{mana:4,aim:'enemyRow',text:'Снимает броню с существ вражеского ряда, затем наносит им 2 урона.',effect:sequence({kind:'stripArmor',scope:'row'},{kind:'damageGroup',scope:'row',amount:2})}),
 // Secret decks: no extra secret slots and no change to legendary secret pools.
 mokka.unit('grove-apparition','Дух чащи',5,{mana:5,attack:3,health:4,text:'При выходе устанавливает секрет «Ложный след», если это возможно.',abilities:[{on:'deploy',effect:arm('false-trail')}]}),
 viola.spell('mirror-seal','Зеркальная печать',5,{mana:3,text:'Устанавливает секрет «Зеркальная стена», если возможно. Берёт карту.',effect:sequence(arm('mirror-wall'),draw())}),
 // Second-star supports for the remaining six SR heroines.
 sevra.unit('patrol-lynx','Рысь дозора',2,{mana:3,attack:2,health:3,rush:true,text:'Натиск. После убийства в бою берёт карту.',abilities:[{on:'kill',effect:draw()}]}),
 rivena.unit('copper-scout','Медный разведчик',2,{mana:3,attack:2,health:3,tribe:'mech',aim:'enemyUnit',text:'Механизм. При выходе снимает всю броню с выбранного врага.',abilities:[{on:'deploy',effect:{kind:'stripArmor',scope:'target'}}]}),
 yasna.spell('healing-compress','Лечебный компресс',2,{mana:2,aim:'allyUnit',text:'Лечит союзное существо на 3 и даёт ему оберег.',effect:sequence({kind:'heal',amount:3},{kind:'grantWard',scope:'target'})}),
 melissa.unit('honey-swarm','Медовый рой',2,{mana:2,attack:1,health:3,text:'При выходе лечит героя на 2.',abilities:[{on:'deploy',effect:healHero(2)}]}),
 tasya.secret('dusk-trap','Сумеречный капкан',2,{mana:2,trigger:'enemyUnitPlayed',text:'Секрет: после выхода существа врага наносит ему 2 урона и берёт карту.',effect:sequence({kind:'damage',amount:2},draw())}),
 niveya.spell('quiet-pool','Тихая заводь',2,{mana:3,text:'Лечит всех ваших существ на 2 и вашего героя на 3.',effect:sequence({kind:'healAllies',amount:2},healHero(3))}),
]
