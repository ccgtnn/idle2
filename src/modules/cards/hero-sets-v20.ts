// First post-launch star expansion: six SSR cards at 5★ and six SR cards at 2★.
// All cards are independently usable, including without the paired legendary.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const yuna=set('ssr07','nature'),niksa=set('ssr05','shadow')
const brida=set('ssr08','nature'),safira=set('ssr10','steel')
const liora=set('ssr19','nature'),helga=set('ssr50','arcane')
const eira=set('wolf','steel'),velma=set('sr03','nature'),silva=set('sr05','water')
const brina=set('sr06','nature'),lissa=set('fox','nature'),elyria=set('sr12','arcane')
const draw=(count=1):Effect=>({kind:'draw',count})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const mana=(amount:number):Effect=>({kind:'restoreMana',amount})
const poison=(amount:number):Effect=>({kind:'poison',scope:'target',amount})

export const v20Cards:readonly Card[]=[
 // Poison: stall large attackers, then turn accumulated poison into a board clear.
 yuna.unit('venom-sentinel','Ядовитый хранитель',5,{mana:5,attack:3,health:5,taunt:true,aim:'enemyUnit',text:'Провокация. При выходе накладывает яд 3 на врага.',abilities:[{on:'deploy',effect:poison(3)}]}),
 niksa.spell('twilight-alchemy','Алхимия сумрака',5,{mana:5,text:'Наносит отравленным врагам 3 урона. Затем наносит всем существам врага 2 урона.',effect:sequence({kind:'damageGroup',scope:'enemyUnits',amount:3,poisonedOnly:true},{kind:'damageGroup',scope:'enemyUnits',amount:2})}),
 // Wounded: a tempo unit and a dedicated answer that replaces itself.
 brida.unit('brida-falcon','Сокол Бриды',5,{mana:4,attack:3,health:3,rush:true,aim:'enemyUnit',text:'Натиск. При выходе: 1 урон врагу, раненому — 3.',abilities:[{on:'deploy',effect:{kind:'woundedDamage',scope:'target',base:1,wounded:3}}]}),
 safira.spell('sapphire-blade','Сапфировый клинок',5,{mana:5,aim:'enemyUnit',text:'Уничтожает раненого врага с 5 HP или меньше. Иначе наносит 3 урона. Берёт карту.',effect:sequence({kind:'executeWounded',threshold:5,otherwise:3},draw())}),
 // Mana flow: spend real mana first, then restore within the current maximum.
 liora.spell('life-spring','Родник жизни',5,{mana:3,text:'Лечит героя на 4. Восстанавливает 1 ману. Берёт карту.',effect:sequence({kind:'heal',hero:true,amount:4},mana(1),draw())}),
 helga.unit('celestial-bastion','Астральный хранитель',5,{mana:6,attack:4,health:6,taunt:true,ward:true,text:'Провокация. Оберег. При выходе восстанавливает 2 маны.',abilities:[{on:'deploy',effect:mana(2)}]}),
 // SR: versatile second-star supports, no SSR required.
 eira.unit('pack-guardian','Страж стаи',2,{mana:3,attack:2,health:3,armor:1,taunt:true,text:'Провокация. 1 броня.',abilities:[]}),
 velma.spell('frozen-snare','Ледяная западня',2,{mana:2,aim:'enemyUnit',text:'Наносит 1 урон существу врага и замораживает его.',effect:sequence({kind:'damage',amount:1},{kind:'freeze'})}),
 silva.spell('tide-compass','Компас приливов',2,{mana:2,text:'Берёт карту. Даёт вашему герою 2 брони.',effect:sequence(draw(),armor(2))}),
 brina.unit('emerald-carapace','Изумрудный панцирь',2,{mana:2,attack:1,health:3,taunt:true,text:'Провокация. После урона существу в бою накладывает яд 1.',abilities:[{on:'damageDealt',effect:poison(1)}]}),
 lissa.spell('restoration-chalice','Чаша восстановления',2,{mana:3,aim:'allyCharacter',text:'Лечит союзное существо или героя на 4. Берёт карту.',effect:sequence({kind:'heal',amount:4},draw())}),
 elyria.spell('moon-ward','Лунный оберег',2,{mana:2,aim:'allyUnit',text:'Даёт союзному существу +0/+1 и оберег.',effect:sequence({kind:'buffStats',scope:'target',health:1},{kind:'grantWard',scope:'target'})}),
]
