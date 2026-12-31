// Final seven fifth-star SSR pairs. All are optional upgrades, not requirements
// to own a second legendary; use only existing effects and trigger contracts.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const sana=set('ssr24','nature'),neris=set('ssr22','water')
const maren=set('ssr13','arcane'),lumi=set('ssr49','arcane')
const tilda=set('ssr12','steel'),iskra=set('ssr15','fire')
const drema=set('ssr31','arcane'),petra=set('ssr37','steel')
const odetta=set('ssr14','water'),elida=set('ssr43','water')
const nella=set('ssr17','arcane'),astraya=set('ssr41','arcane')
const meilin=set('ssr21','nature'),kora=set('ssr28','water')
const draw=(count=1):Effect=>({kind:'draw',count})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})

export const v26Cards:readonly Card[]=[
 // Restoration: actual healing, never overheal, activates living listeners.
 sana.unit('lotus-spirit','Лотосовый дух',5,{mana:4,attack:3,health:4,text:'При выходе лечит вашего героя на 2. Когда союзник восстанавливает здоровье, получает +1 к атаке.',abilities:[{on:'deploy',effect:healHero(2)},{on:'allyHealed',effect:{kind:'buffAttack',amount:1}}]}),
 neris.unit('coral-healer','Коралловая лекарка',5,{mana:4,attack:2,health:5,text:'При выходе лечит всех ваших существ на 1. Когда союзник восстанавливает здоровье, получает 1 броню.',abilities:[{on:'deploy',effect:{kind:'healAllies',amount:1}},{on:'allyHealed',effect:{kind:'buffStats',scope:'source',armor:1}}]}),
 // Resonance counts this turn's real spells; deploying a unit is not a spell.
 maren.spell('crystal-harp','Хрустальная арфа',5,{mana:3,aim:'enemyUnit',text:'Наносит существу 1 урон за каждое ваше заклинание в этот ход, включая это (до 4). Берёт две карты.',effect:sequence({kind:'resonanceDamage',scope:'target',base:0,cap:4},draw(2))}),
 lumi.unit('storm-conductor','Грозовой проводник',5,{mana:4,attack:3,health:4,aim:'enemyUnit',text:'При выходе наносит существу 2 урона плюс 1 за каждое ваше заклинание в этот ход (до 5).',abilities:[{on:'deploy',effect:{kind:'resonanceDamage',scope:'target',base:2,cap:5}}]}),
 // Mech bodies work alone, with additional value on a built board.
 tilda.unit('assembly-automaton','Сборочный автомат',5,{mana:4,attack:3,health:4,tribe:'mech',text:'Механизм. При выходе призывает помощника 1/2 и даёт всем вашим механизмам 1 броню.',abilities:[{on:'deploy',effect:sequence(summon('copper-helper'),{kind:'buffStats',scope:'tribe',tribe:'mech',armor:1})}]}),
 iskra.unit('spark-reactor','Искровой реактор',5,{mana:4,attack:3,health:4,tribe:'mech',text:'Механизм. После гибели союзного механизма получает +1 к атаке и 1 броню. При гибели наносит 2 урона случайному существу врага.',abilities:[{on:'allyMechDied',effect:{kind:'buffStats',scope:'source',attack:1,armor:1}},{on:'death',effect:{kind:'randomDamage',amount:2}}]}),
 // Counterattacks require surviving an actual enemy attack.
 drema.unit('twilight-guardian','Стражница сумерек',5,{mana:5,attack:3,health:6,taunt:true,text:'Провокация. Выжив после атаки врага, лечит себя на 2 и даёт вашему герою 1 броню.',abilities:[{on:'defended',effect:sequence({kind:'heal',amount:2,source:true},armor(1))}]}),
 petra.unit('mirror-warrior','Зеркальная воительница',5,{mana:5,attack:3,health:5,armor:2,taunt:true,text:'Провокация. 2 брони. Выжив после атаки врага, наносит нападавшему 2 урона и получает 1 броню.',abilities:[{on:'defended',effect:sequence({kind:'counterDamage',amount:2},{kind:'buffStats',scope:'source',armor:1})}]}),
 // A blocked passage still draws a card; armor is conditional on relocation.
 odetta.spell('current-map','Карта течений',5,{mana:2,aim:'allyUnit',text:'Перемещает союзника в другой ряд, если возможно, и при успехе даёт ему 2 брони. Берёт карту.',effect:sequence({kind:'relocate',then:{kind:'buffStats',scope:'target',armor:2}},draw())}),
 elida.unit('tide-vanguard','Приливный авангард',5,{mana:4,attack:3,health:4,text:'При выходе призывает духа волны 1/3. Даёт другим союзникам в своём ряду +1 к здоровью.',abilities:[{on:'deploy',effect:sequence(summon('wave-sprite'),{kind:'buffStats',scope:'otherSourceRow',health:1})}]}),
 // Suppression and its payoff, never reducing attack below zero.
 nella.spell('silence-seal','Печать тишины',5,{mana:3,aim:'enemyUnit',text:'Снижает атаку выбранного вражеского существа на 3. Берёт карту.',effect:sequence({kind:'weaken',scope:'target',amount:3},draw())}),
 astraya.spell('gravity-vortex','Гравитационный вихрь',5,{mana:4,aim:'enemyRow',text:'Снижает атаку существ вражеского ряда на 2. Наносит 3 урона тем из них, у кого атака 2 или меньше.',effect:sequence({kind:'weaken',scope:'row',amount:2},{kind:'weakDamage',scope:'row',maxAttack:2,amount:3})}),
 // Single-hit wards do not stack and can protect warriors independent of heal.
 meilin.unit('jade-crane','Нефритовый журавль',5,{mana:4,attack:3,health:4,ward:true,aim:'allyUnit',text:'Оберег. При выходе лечит выбранное союзное существо на 3 и даёт ему оберег.',abilities:[{on:'deploy',effect:sequence({kind:'heal',amount:3},{kind:'grantWard',scope:'target'})}]}),
 kora.unit('pearlescent-guardian','Перламутровый страж',5,{mana:4,attack:3,health:4,ward:true,taunt:true,text:'Провокация. Оберег. При выходе призывает жемчужного духа 1/1 с оберегом.',abilities:[{on:'deploy',effect:summon('pearl-spirit')}]}),
]
