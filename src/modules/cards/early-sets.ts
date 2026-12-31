// Every R/SR heroine has her own playable card and one first-star support.
// All effects use the existing shared handlers, not heroine-specific rule branches.
import {heroCard,set,sequence} from './card-builders'
import type {Card,Effect,UnitCard} from './model'
import type {Hero} from '../../core/cast'
const draw=(count=1):Effect=>({kind:'draw',count})
const heal=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const hand=(attack:number,health:number):Effect=>({kind:'buffHand',scope:'randomUnit',attack,health})
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})
const stats=(attack:number,health:number,armor?:number):Effect=>({kind:'buffStats',scope:'target',attack,health,armor})

export const earlyIds=['wolf','sr02','sr03','cat','r02','sr04','sr05','sr06','r03','r04','fox','sr08','sr09','r05','r06','sr10','sr11','sr12','r07','r08'] as const satisfies readonly Hero[]
const eira=set('wolf','steel'),sevra=set('sr02','nature'),velma=set('sr03','nature'),mira=set('cat','steel'),shana=set('r02','steel')
const rivena=set('sr04','steel'),silva=set('sr05','water'),brina=set('sr06','nature'),enni=set('r03','arcane'),della=set('r04','nature')
const lissa=set('fox','nature'),yasna=set('sr08','nature'),melissa=set('sr09','nature'),agata=set('r05','nature'),roni=set('r06','water')
const tasya=set('sr10','shadow'),niveya=set('sr11','water'),elyria=set('sr12','arcane'),bonita=set('r07','steel'),lianna=set('r08','nature')
export const earlyCards:readonly Card[]=[
 // Huntresses
 heroCard('wolf',{mana:3,attack:3,health:4,armor:1,taunt:true,school:'steel',text:'Провокация. 1 броня.',abilities:[]}),
 eira.spell('pack-shield','Щит стаи',1,{mana:2,aim:'allyUnit',text:'Даёт союзному существу +0/+2 и 2 брони.',effect:stats(0,2,2)}),
 heroCard('sr02',{mana:3,attack:3,health:3,rush:true,school:'nature',text:'Натиск. После убийства получает +1 к атаке.',abilities:[{on:'kill',effect:{kind:'buffAttack',amount:1}}]}),
 sevra.spell('drive-maneuver','Загонный манёвр',1,{mana:3,aim:'enemyRow',text:'Наносит 2 урона каждому существу в выбранном ряду врага.',effect:{kind:'damageGroup',scope:'row',amount:2}}),
 heroCard('sr03',{mana:2,attack:2,health:2,rush:true,school:'nature',text:'Натиск. Замораживает существо после урона в бою.',abilities:[{on:'damageDealt',effect:{kind:'freeze'}}]}),
 velma.spell('catch-net','Ловчая сеть',1,{mana:1,aim:'enemyUnit',text:'Замораживает врага. Берёт карту.',effect:sequence({kind:'freeze'},draw())}),
 heroCard('cat',{mana:1,attack:1,health:2,rush:true,school:'steel',text:'Натиск.',abilities:[]}),
 mira.weapon('mira-bow','Лук Миры',1,{mana:2,attack:1,durability:3,text:'Герой получает оружие 1/3.'}),
 heroCard('r02',{mana:2,attack:2,health:3,taunt:true,school:'steel',text:'Провокация.',abilities:[]}),
 shana.spell('spear-line','Копейный строй',1,{mana:1,aim:'allyUnit',text:'Даёт союзному существу +1/+1.',effect:stats(1,1)}),

 // Researchers
 heroCard('sr04',{mana:3,attack:2,health:4,school:'steel',text:'При выходе снимает всю броню с существ врага.',abilities:[{on:'deploy',effect:{kind:'stripArmor',scope:'enemyUnits'}}]}),
 rivena.spell('magnetic-pulse','Магнитный импульс',1,{mana:2,aim:'enemyUnit',text:'Снимает броню с врага, затем наносит 2 урона.',effect:sequence({kind:'stripArmor',scope:'target'},{kind:'damage',amount:2})}),
 heroCard('sr05',{mana:3,attack:3,health:3,school:'water',text:'При выходе берёт карту.',abilities:[{on:'deploy',effect:draw()}]}),
 silva.spell('tidal-map','Карта приливов',1,{mana:2,aim:'enemyRow',text:'Наносит 1 урон и замораживает существ выбранного ряда врага.',effect:{kind:'rowFreeze',amount:1}}),
 heroCard('sr06',{mana:2,attack:1,health:3,school:'nature',text:'При выходе призывает жука 1/1, накладывающего яд 1 после урона в бою.',abilities:[{on:'deploy',effect:summon('emerald-beetle')}]}),
 brina.spell('beetle-scout','Изумрудный жук',1,{mana:1,text:'Призывает жука 1/1. После урона в бою он накладывает яд 1.',effect:summon('emerald-beetle')}),
 heroCard('r03',{mana:1,attack:1,health:2,school:'arcane',text:'При выходе берёт карту.',abilities:[{on:'deploy',effect:draw()}]}),
 enni.spell('signal-flare','Сигнальная вспышка',1,{mana:2,aim:'enemyUnit',text:'Наносит врагу 1 урон. Берёт карту.',effect:sequence({kind:'damage',amount:1},draw())}),
 heroCard('r04',{mana:1,attack:1,health:2,school:'nature',text:'При выходе даёт вашему герою 1 броню.',abilities:[{on:'deploy',effect:armor(1)}]}),
 della.spell('survey-map','Карта местности',1,{mana:1,text:'Берёт карту. Даёт случайному существу в руке +0/+1.',effect:sequence(draw(),hand(0,1))}),

 // Healers
 heroCard('fox',{mana:2,attack:1,health:3,school:'nature',text:'При выходе лечит героя на 2. В конце хода лечит героя на 1.',abilities:[{on:'deploy',effect:heal(2)},{on:'turnEnd',effect:heal(1)}]}),
 lissa.spell('fox-heal','Свет Лиссы',1,{mana:2,aim:'allyCharacter',text:'Лечит союзного героя или существо на 4.',effect:{kind:'heal',amount:4}}),
 heroCard('sr08',{mana:3,attack:3,health:3,school:'nature',text:'При выходе воскрешает союзника за 1 ману или дешевле, без эффекта выхода.',abilities:[{on:'deploy',effect:{kind:'revive',maxMana:1}}]}),
 yasna.spell('linen-bandage','Льняная повязка',1,{mana:1,aim:'allyUnit',text:'Лечит союзное существо на 3.',effect:{kind:'heal',amount:3}}),
 heroCard('sr09',{mana:3,attack:2,health:4,school:'nature',text:'При выходе лечит героя на 2 и даёт всем существам в руке +0/+1.',abilities:[{on:'deploy',effect:sequence(heal(2),{kind:'buffHand',scope:'allUnits',health:1})}]}),
 melissa.spell('honey-balm','Медовый бальзам',1,{mana:1,text:'Лечит героя на 3. Даёт случайному существу в руке +1/+1.',effect:sequence(heal(3),hand(1,1))}),
 heroCard('r05',{mana:2,attack:1,health:3,school:'nature',text:'При выходе лечит вашего героя на 3.',abilities:[{on:'deploy',effect:heal(3)}]}),
 agata.spell('herbal-draught','Травяной настой',1,{mana:1,text:'Лечит героя на 2 и даёт 1 броню.',effect:sequence(heal(2),armor(1))}),
 heroCard('r06',{mana:1,attack:1,health:2,school:'water',text:'При выходе лечит героя на 1.',abilities:[{on:'deploy',effect:heal(1)}]}),
 roni.spell('dock-medic-kit','Походная аптечка',1,{mana:2,aim:'allyCharacter',text:'Лечит союзного героя или существо на 4.',effect:{kind:'heal',amount:4}}),

 // The Restful faction
 heroCard('sr10',{mana:3,attack:3,health:3,school:'shadow',text:'При выходе устанавливает секрет «Лесной капкан», если возможно.',abilities:[{on:'deploy',effect:{kind:'armSecrets',cards:['fern-snare'],count:1}}]}),
 tasya.secret('fern-snare','Лесной капкан',1,{mana:2,trigger:'heroAttackedByUnit',text:'Секрет: когда существо атакует вашего героя, наносит нападающему 2 урона.',effect:{kind:'damage',amount:2}}),
 heroCard('sr11',{mana:3,attack:2,health:4,school:'water',text:'В конце хода лечит всех ваших существ на 1.',abilities:[{on:'turnEnd',effect:{kind:'healAllies',amount:1}}]}),
 niveya.spell('tranquil-bell','Колокол покоя',1,{mana:2,aim:'enemyUnit',text:'Замораживает врага и лечит вашего героя на 2.',effect:sequence({kind:'freeze'},heal(2))}),
 heroCard('sr12',{mana:2,attack:2,health:2,armor:1,school:'arcane',text:'1 броня. При выходе даёт герою 2 брони.',abilities:[{on:'deploy',effect:armor(2)}]}),
 elyria.spell('evasion-ward','Оберег уклонения',1,{mana:2,aim:'allyUnit',text:'Даёт союзному существу +1 к атаке и 2 брони.',effect:stats(1,0,2)}),
 heroCard('r07',{mana:2,attack:1,health:4,taunt:true,school:'steel',text:'Провокация.',abilities:[]}),
 bonita.spell('gate-bolt','Засов ворот',1,{mana:1,aim:'allyUnit',text:'Даёт союзному существу +0/+1 и 2 брони.',effect:stats(0,1,2)}),
 heroCard('r08',{mana:2,attack:2,health:2,school:'nature',text:'При выходе даёт случайному существу в руке +1/+1.',abilities:[{on:'deploy',effect:hand(1,1)}]}),
 lianna.spell('travel-provisions','Дорожные припасы',1,{mana:2,text:'Берёт 2 карты.',effect:draw(2)}),
]
export const earlyTokens:readonly UnitCard[]=[
 {id:'emerald-beetle',name:'Жук-разведчик',art:'beetle-scout',type:'unit',school:'nature',mana:1,rarity:'common',attack:1,health:1,token:true,text:'После урона существу в бою накладывает яд 1.',abilities:[{on:'damageDealt',effect:{kind:'poison',scope:'target',amount:1}}]},
]
