// Further star rewards, expressed as independent cards with the shared Effect DSL.
import {set,sequence,unique} from './card-builders'
import type {Card,Effect} from './model'

const cel=set('cel','arcane'),fibi=set('ssr38','arcane')
const veyra=set('ssr42','shadow'),juna=set('ssr36','shadow')
const taira=set('ssr26','nature'),zora=set('ssr20','arcane')
const eira=set('wolf','steel'),velma=set('sr03','nature'),silva=set('sr05','water')
const brina=set('sr06','nature'),lissa=set('fox','nature'),elyria=set('sr12','arcane')
const draw=(count=1):Effect=>({kind:'draw',count})
const copyDeck:Effect={kind:'copyCard',from:'enemyDeck'}
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const ward:Effect={kind:'grantWard',scope:'source'}

export const v22Cards:readonly Card[]=[
 // Copy generation and payoff, with no new rules for borrowed cards.
 cel.unit('mirror-sentinel','Зеркальный страж',5,{mana:4,attack:2,health:4,text:'При выходе копирует карту из колоды врага. После розыгрыша вами копии получает оберег.',abilities:[{on:'deploy',effect:copyDeck},{on:'copiedPlayed',effect:ward}]}),
 fibi.spell('false-bottom','Двойное дно',5,{mana:3,text:'Копирует случайную карту из колоды врага. Берёт карту из вашей колоды.',effect:sequence(copyDeck,draw())}),
 // Cultists: build a formation, or threaten a delayed strike after a trade.
 veyra.spell('black-standard','Чёрный штандарт',5,{mana:4,text:'Призывает двух культистов 1/1. Даёт всем вашим культистам +1 к атаке.',effect:sequence({kind:'summon',card:'cultist-echo',count:2},{kind:'buffStats',scope:'tribe',tribe:'cultist',attack:1})}),
 juna.unit('silent-acolyte','Безмолвный послушник',5,{mana:4,attack:3,health:4,tribe:'cultist',text:'Культист. При гибели: 1 урон герою врага, +1 за каждых двух погибших союзных культистов (до 4).',abilities:[{on:'death',effect:{kind:'cultistDamage',scope:'hero',base:1,step:2,cap:4}}]}),
 // Singleton rewards still have a useful base mode when a deck contains repeats.
 taira.unit('amber-griffin','Янтарный грифон',5,{mana:4,attack:3,health:4,text:'В конце хода лечит героя на 2. При выходе получает оберег, если исходная колода без повторов.',abilities:[{on:'deploy',effect:unique(ward)},{on:'turnEnd',effect:healHero(2)}]}),
 zora.spell('prismatic-rift','Призматический разлом',5,{mana:4,aim:'enemyRow',text:'Снимает броню и наносит 1 урон вражескому ряду. Если исходная колода без повторов — ещё 2 урона.',effect:sequence({kind:'stripArmor',scope:'row'},{kind:'damageGroup',scope:'row',amount:1},unique({kind:'damageGroup',scope:'row',amount:2}))}),
 // Third-star alternatives for the first six SR heroines.
 eira.weapon('ranger-blade','Клинок следопыта',3,{mana:3,attack:2,durability:3,text:'Герой получает оружие 2/3.'}),
 velma.spell('blizzard-dart','Метельный дротик',3,{mana:2,aim:'enemyUnit',text:'Наносит существу 2 урона, замороженному — 4.',effect:{kind:'damage',amount:2,frozenAmount:4}}),
 silva.unit('compass-crab','Краб-навигатор',3,{mana:3,attack:2,health:3,armor:1,text:'1 броня. При выходе берёт карту.',abilities:[{on:'deploy',effect:draw()}]}),
 brina.unit('amber-beetle','Янтарный жук',3,{mana:3,attack:2,health:3,text:'После урона существу в бою накладывает яд 2.',abilities:[{on:'damageDealt',effect:{kind:'poison',scope:'target',amount:2}}]}),
 lissa.unit('healing-fox','Лисёнок-целитель',3,{mana:3,attack:2,health:3,aim:'allyUnit',text:'При выходе лечит союзное существо на 4.',abilities:[{on:'deploy',effect:{kind:'heal',amount:4}}]}),
 elyria.unit('silver-guardian','Серебряный страж',3,{mana:3,attack:2,health:3,taunt:true,ward:true,text:'Провокация. Оберег.',abilities:[]}),
]
