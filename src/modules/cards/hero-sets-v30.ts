// Final sixth-star rewards. Each pair shares an archetype, not an ownership requirement.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const brida=set('ssr08','nature'),safira=set('ssr10','steel')
const tilda=set('ssr12','steel'),iskra=set('ssr15','fire')
const drema=set('ssr31','arcane'),petra=set('ssr37','steel')
const odetta=set('ssr14','water'),elida=set('ssr43','water')
const nella=set('ssr17','arcane'),astraya=set('ssr41','arcane')
const meilin=set('ssr21','nature'),kora=set('ssr28','water')
const liora=set('ssr19','nature'),helga=set('ssr50','arcane')
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})
const draw:Effect={kind:'draw',count:1}
const restore=(amount:number):Effect=>({kind:'restoreMana',amount})
const weakenAll:Effect={kind:'weaken',scope:'enemyUnits',amount:1}
const weakHit=(amount:number):Effect=>({kind:'weakDamage',scope:'randomWeak',maxAttack:2,amount})
const ward:Effect={kind:'grantWard',scope:'randomAlly'}

export const v30Cards:readonly Card[]=[
 // Wounded enemies: random pressure or a targeted execution. Full-health enemies are not executed.
 brida.unit('tracking-lynx','Рысь-следопыт',6,{mana:3,attack:2,health:3,rush:true,text:'Натиск. При выходе наносит 2 урона случайному раненому вражескому существу.',abilities:[{on:'deploy',effect:{kind:'woundedDamage',scope:'randomWounded',base:0,wounded:2}}]}),
 safira.unit('sapphire-crossbow','Сапфировая арбалетчица',6,{mana:4,attack:3,health:3,aim:'enemyUnit',text:'При выходе уничтожает раненое вражеское существо с 4 HP или меньше. Иначе наносит ему 2 урона.',abilities:[{on:'deploy',effect:{kind:'executeWounded',threshold:4,otherwise:2}}]}),
 // Mechanisms have their own bodies/fodder. Only friendly mech deaths trigger the turret.
 tilda.unit('repair-spider','Ремонтный паук',6,{mana:3,attack:2,health:2,tribe:'mech',text:'Механизм. При выходе призывает помощника 1/2 и даёт вашим механизмам +1 к здоровью.',abilities:[{on:'deploy',effect:sequence(summon('copper-helper'),{kind:'buffStats',scope:'tribe',tribe:'mech',health:1})}]}),
 iskra.unit('spark-turret','Разрядная турель',6,{mana:4,attack:3,health:4,tribe:'mech',text:'Механизм. При выходе и после гибели союзного механизма наносит 1 урон случайному вражескому существу.',abilities:[{on:'deploy',effect:{kind:'randomDamage',amount:1}},{on:'allyMechDied',effect:{kind:'randomDamage',amount:1}}]}),
 // Defended fires only on survival of a real enemy attack.
 drema.unit('dreamcatcher','Ловец снов',6,{mana:3,attack:2,health:4,taunt:true,text:'Провокация. Выжив после атаки врага, берёт карту.',abilities:[{on:'defended',effect:draw}]}),
 petra.unit('mirror-watch','Зеркальный караул',6,{mana:3,attack:2,health:3,taunt:true,text:'Провокация. Выжив после атаки врага, наносит нападавшему 1 урон и даёт другим вашим существам 1 броню.',abilities:[{on:'defended',effect:sequence({kind:'counterDamage',amount:1},{kind:'buffStats',scope:'otherAllies',armor:1})}]}),
 // Relocation rewards the destination row only after a successful move. Draw remains unconditional.
 odetta.spell('guiding-star','Путеводная звезда',6,{mana:3,aim:'allyUnit',text:'Перемещает союзника в другой ряд. При успехе даёт существам в новом ряду +1/+1. Берёт карту.',effect:sequence({kind:'relocate',then:{kind:'buffStats',scope:'targetRow',attack:1,health:1}},draw)}),
 elida.unit('reef-captain','Капитан рифов',6,{mana:4,attack:3,health:4,aim:'allyUnit',text:'При выходе перемещает союзника в другой ряд. При успехе даёт существам в новом ряду +1 к здоровью и 1 броню.',abilities:[{on:'deploy',effect:{kind:'relocate',then:{kind:'buffStats',scope:'targetRow',health:1,armor:1}}}]}),
 // Weakening precedes payoff; attack cannot become negative.
 nella.unit('balance-pendulum','Маятник равновесия',6,{mana:4,attack:3,health:3,text:'При выходе снижает атаку всех вражеских существ на 1. В конце хода наносит 1 урон случайному врагу-существу с атакой 2 или меньше.',abilities:[{on:'deploy',effect:weakenAll},{on:'turnEnd',effect:weakHit(1)}]}),
 astraya.spell('astral-prism','Астральная призма',6,{mana:3,text:'Снижает атаку всех вражеских существ на 1. Наносит 2 урона случайному вражескому существу с атакой 2 или меньше.',effect:sequence(weakenAll,weakHit(2))}),
 // Single-hit protections do not stack; the pearl token already has a ward.
 meilin.unit('jade-stag','Нефритовый олень',6,{mana:3,attack:2,health:3,ward:true,text:'Оберег. При выходе лечит всех ваших существ на 1 и даёт оберег случайному союзнику без него.',abilities:[{on:'deploy',effect:sequence({kind:'healAllies',amount:1},ward)}]}),
 kora.spell('tide-shell','Раковина прилива',6,{mana:3,text:'Призывает жемчужного духа 1/1 с оберегом. Даёт оберег случайному союзнику без него и вашему герою 2 брони.',effect:sequence(summon('pearl-spirit'),ward,{kind:'buffStats',scope:'hero',armor:2})}),
 // Pay printed cost before refund; restoration is capped at current maximum, never ramp.
 liora.spell('radiant-bloom','Сияющее цветение',6,{mana:4,text:'Призывает двух духов света 2/2. Восстанавливает 1 ману.',effect:sequence(summon('light-wisp',2),restore(1))}),
 helga.unit('ether-prism','Хранительница эфира',6,{mana:4,attack:3,health:4,taunt:true,text:'Провокация. При выходе восстанавливает 1 ману и берёт карту.',abilities:[{on:'deploy',effect:sequence(restore(1),draw)}]}),
]
