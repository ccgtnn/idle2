// Sixth-star alternatives in six independent paired archetypes.
// New card data only; all effects, timing and limits are engine-owned.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const freya=set('ssr06','steel'),lucetta=set('ssr29','arcane')
const lota=set('ssr39','shadow'),kitsuna=set('ssr47','fire')
const vesta=set('ssr01','steel'),ruta=set('ssr04','steel')
const kaya=set('ssr03','nature'),plyuma=set('ssr32','nature')
const sana=set('ssr24','nature'),neris=set('ssr22','water')
const maren=set('ssr13','arcane'),lumi=set('ssr49','arcane')
const draw:Effect={kind:'draw',count:1}
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const summon=(card:string):Effect=>({kind:'summon',card,count:1})
const buffHand=(scope:'randomUnit'|'allUnits',attack:number,health:number):Effect=>({kind:'buffHand',scope,attack,health})

export const v29Cards:readonly Card[]=[
 // Hand buffs remain per hand instance. Only a played empowered unit triggers the mentor.
 freya.unit('field-armorer','Полевая оружейница',6,{mana:3,attack:2,health:3,text:'При выходе даёт всем существам в руке +1 к атаке. После убийства в бою даёт случайному существу в руке +1/+1.',abilities:[{on:'deploy',effect:buffHand('allUnits',1,0)},{on:'kill',effect:buffHand('randomUnit',1,1)}]}),
 lucetta.unit('astral-mentor','Астральная наставница',6,{mana:4,attack:3,health:4,text:'При выходе даёт случайному существу в руке +1/+1. После розыгрыша вами усиленного в руке существа берёт карту.',abilities:[{on:'deploy',effect:buffHand('randomUnit',1,1)},{on:'empoweredPlayed',effect:draw}]}),
 // Sacrifice kills explicitly; ordinary combat deaths do not trigger the idol.
 lota.spell('union-sigil','Печать единения',6,{mana:3,aim:'allyUnit',text:'Жертвует выбранным союзным существом. Даёт выжившим союзным существам +1/+1 и вашему герою 2 брони.',effect:{kind:'sacrifice',scope:'target',then:sequence({kind:'buffStats',scope:'allAllies',attack:1,health:1},armor(2))}}),
 kitsuna.unit('foxfire-idol','Идол лисьего огня',6,{mana:4,attack:3,health:4,text:'При выходе призывает лисьего духа 1/2. После вашей жертвы наносит 2 урона случайному вражескому существу.',abilities:[{on:'deploy',effect:summon('fox-wisp')},{on:'allySacrificed',effect:{kind:'randomDamage',amount:2}}]}),
 // Useful without a weapon; attack scaling and tempering never mutate card definitions.
 vesta.unit('crossbow-sentry','Арбалетчица дозора',6,{mana:4,attack:3,health:4,aim:'enemyUnit',text:'При выходе наносит существу 1 урон плюс атаку вашего оружия (до 5).',abilities:[{on:'deploy',effect:{kind:'weaponDamage',base:1,cap:5}}]}),
 ruta.spell('steel-tempering','Закалка стали',6,{mana:3,text:'Даёт вашему герою 3 брони. Даёт его оружию +1 к атаке и +1 прочность, если оно есть.',effect:sequence(armor(3),{kind:'temperWeapon',attack:1,durability:1})}),
 // Count the scout only if actually summoned; one-hit wards choose distinct unwarded allies.
 kaya.unit('winged-commander','Крылатая предводительница',6,{mana:4,attack:3,health:3,aim:'enemyUnit',text:'При выходе призывает воздушного разведчика 1/1. Наносит существу 1 урон за каждое ваше существо (до 4).',abilities:[{on:'deploy',effect:sequence(summon('wind-scout'),{kind:'swarmDamage',scope:'target',base:0,cap:4})}]}),
 plyuma.spell('silver-pollen','Серебряная пыльца',6,{mana:3,text:'Призывает фею 1/2. Даёт оберег двум случайным союзным существам без оберега, если возможно.',effect:sequence(summon('grove-spirit'),{kind:'grantWard',scope:'randomAlly',count:2})}),
 // A ward protects only allies still wounded after restoration.
 sana.spell('lotus-dawn','Рассвет лотоса',6,{mana:3,text:'Лечит всех ваших существ на 2. Даёт оберег тем из них, кто остался ранен.',effect:sequence({kind:'healAllies',amount:2},{kind:'grantWard',scope:'allAllies',woundedOnly:true})}),
 neris.unit('rescue-dolphin','Дельфин-спасатель',6,{mana:4,attack:3,health:4,rush:true,text:'Натиск. После убийства в бою лечит всех ваших существ на 2.',abilities:[{on:'kill',effect:{kind:'healAllies',amount:2}}]}),
 // Only actual spells count. Unit deployment does not increment spell resonance.
 maren.unit('tide-tuning-fork','Камертон прилива',6,{mana:4,attack:3,health:4,text:'При выходе берёт карту. После каждого вашего заклинания даёт вашему герою 1 броню.',abilities:[{on:'deploy',effect:draw},{on:'spellPlayed',effect:armor(1)}]}),
 lumi.unit('tempest-jellyfish','Грозовая медуза',6,{mana:4,attack:2,health:4,aim:'enemyRow',text:'При выходе наносит существам вражеского ряда 1 урон плюс 1 за каждое ваше заклинание в этот ход (до 3).',abilities:[{on:'deploy',effect:{kind:'resonanceDamage',scope:'row',base:1,cap:3}}]}),
]
