// Sixth-star rewards for five paired archetypes and one additional ice reward.
// All effects are already supported by the shared deterministic engine.
import {set,sequence,unique} from './card-builders'
import type {Card,Effect} from './model'

const iney=set('ssr46','ice'),sol=set('ssr35','ice')
const roxana=set('ssr44','fire'),tessa=set('ssr48','fire')
const mokka=set('ssr34','nature'),viola=set('ssr16','arcane')
const cel=set('cel','arcane'),fibi=set('ssr38','arcane')
const veyra=set('ssr42','shadow'),juna=set('ssr36','shadow')
const taira=set('ssr26','nature'),zora=set('ssr20','arcane')
const draw=(count=1):Effect=>({kind:'draw',count})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const summon=(card:string,count:number):Effect=>({kind:'summon',card,count})

export const v27Cards:readonly Card[]=[
 // Iney already has stars 1–7; never overwrite or insert an earlier reward.
 iney.spell('ice-nursery','Ледяная колыбель',8,{mana:3,text:'Призывает двух элементалей льда 1/1. Если есть замороженный враг, призывает ещё одного.',effect:sequence(summon('ice-elemental',2),{kind:'summonIfFrozen',card:'ice-elemental'})}),
 sol.spell('frozen-tide','Застывшая волна',6,{mana:3,aim:'enemyUnit',text:'Замораживает выбранное вражеское существо. Берёт две карты.',effect:sequence({kind:'freeze'},draw(2))}),
 // Fire: sustained pressure or armor removal, using different roles.
 roxana.unit('cinder-lizard','Уголёк',6,{mana:4,attack:3,health:4,text:'При выходе наносит 2 урона случайному существу врага. После вашего огненного заклинания — 1 урон случайному существу врага.',abilities:[{on:'deploy',effect:{kind:'randomDamage',amount:2}},{on:'spellPlayed',school:'fire',effect:{kind:'randomDamage',amount:1}}]}),
 tessa.unit('obsidian-breaker','Обсидиановый разрушитель',6,{mana:4,attack:4,health:4,text:'При выходе снимает всю броню со всех вражеских существ.',abilities:[{on:'deploy',effect:{kind:'stripArmor',scope:'enemyUnits'}}]}),
 // Existing secret limit and reveal boundaries apply; no legendary pool edits.
 mokka.secret('root-snare','Корневая ловушка',6,{mana:2,trigger:'enemyUnitPlayed',text:'Секрет: после выхода существа врага снижает его атаку на 3 и берёт карту.',effect:sequence({kind:'weaken',scope:'target',amount:3},draw())}),
 viola.secret('silver-reflection','Серебряное отражение',6,{mana:2,trigger:'enemySpellPlayed',text:'Секрет: после заклинания врага даёт вашему герою 3 брони и берёт карту.',effect:sequence({kind:'buffStats',scope:'hero',armor:3},draw())}),
 // Borrowed cards stay copies, without mutating the opposing hand or board.
 cel.spell('double-image','Двойной образ',6,{mana:3,aim:'enemyUnit',text:'Копирует выбранное вражеское существо в вашу руку и снижает его атаку на 2.',effect:sequence({kind:'copyCard',from:'target'},{kind:'weaken',scope:'target',amount:2})}),
 fibi.unit('moonlight-thief','Лунная воровка',6,{mana:3,attack:2,health:3,text:'При выходе копирует случайную карту из руки врага. После розыгрыша вами копии лечит вашего героя на 2.',abilities:[{on:'deploy',effect:{kind:'copyCard',from:'enemyHand'}},{on:'copiedPlayed',effect:healHero(2)}]}),
 // Cultist death counters and board capacity remain engine-owned.
 veyra.unit('veiled-warden','Страж под покровом',6,{mana:4,attack:3,health:4,taunt:true,tribe:'cultist',text:'Культист. Провокация. При гибели призывает двух культистов 1/1.',abilities:[{on:'death',effect:summon('cultist-echo',2)}]}),
 juna.spell('violet-altar','Аметистовый алтарь',6,{mana:3,aim:'enemyUnit',text:'Наносит существу 2 урона, +1 за каждых двух погибших союзных культистов (до 5). Призывает культиста 1/1.',effect:sequence({kind:'cultistDamage',scope:'target',base:2,step:2,cap:5},summon('cultist-echo',1))}),
 // Singleton: normal base effects work in any deck.
 taira.spell('hope-lantern','Светильник надежды',6,{mana:3,text:'Лечит вашего героя на 3. Берёт карту. Если исходная колода без повторов — лечит всех ваших существ на 3.',effect:sequence(healHero(3),draw(),unique({kind:'healAllies',amount:3}))}),
 zora.unit('prism-automaton','Призматический автомат',6,{mana:4,attack:3,health:4,text:'При выходе берёт карту. Если исходная колода без повторов — восстанавливает 2 маны.',abilities:[{on:'deploy',effect:sequence(draw(),unique({kind:'restoreMana',amount:2}))}]}),
]
