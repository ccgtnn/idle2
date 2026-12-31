// V0.16: wounded enemies, mechanical allies, defense reactions and row movement.
import {legend,set,sequence} from './card-builders'
import type {Card,Effect,UnitCard} from './model'
import type {Hero} from '../../core/cast'
export const v16Ids=['ssr08','ssr10','ssr12','ssr15','ssr31','ssr37','ssr14','ssr43'] as const satisfies readonly Hero[]
const brida=set('ssr08','nature'),safira=set('ssr10','steel'),tilda=set('ssr12','steel'),iskra=set('ssr15','fire')
const drema=set('ssr31','arcane'),petra=set('ssr37','steel'),odetta=set('ssr14','water'),elida=set('ssr43','water')
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})
const draw=():Effect=>({kind:'draw',count:1})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const wound=(base:number,wounded:number,scope:'target'|'row'|'enemyUnits'|'randomWounded'='target'):Effect=>({kind:'woundedDamage',scope,base,wounded})
const execute=(threshold:number,otherwise:number):Effect=>({kind:'executeWounded',threshold,otherwise})
const mechBuff=(attack:number,health:number):Effect=>({kind:'buffStats',scope:'tribe',tribe:'mech',attack,health})
const counter=(amount:number):Effect=>({kind:'counterDamage',amount})
const hit=(amount:number):Effect=>({kind:'damage',amount})
const move=(then?:Effect):Effect=>({kind:'relocate',then})
const rowBuff=(attack:number,health:number,armor=0):Effect=>({kind:'buffStats',scope:'otherSourceRow',attack,health,armor})
export const v16Cards:readonly Card[]=[
 legend('ssr08',{mana:6,attack:4,health:6,school:'nature',text:'При выходе наносит 3 урона всем раненым врагам-существам. В конце хода наносит 2 урона случайному раненому врагу-существу.',abilities:[{on:'deploy',effect:wound(0,3,'enemyUnits')},{on:'turnEnd',effect:wound(0,2,'randomWounded')}]}),
 brida.spell('hunter-knot','Узел охотницы',1,{mana:1,aim:'enemyUnit',text:'Наносит существу 1 урон. Если оно ранено — 3.',effect:wound(1,3)}),
 brida.unit('trail-keeper','Следопытка Бриды',2,{mana:2,attack:2,health:3,aim:'enemyUnit',text:'При выходе наносит существу врага 1 урон. Если оно ранено — 2.',abilities:[{on:'deploy',effect:wound(1,2)}]}),
 brida.spell('hunter-net','Сеть охотницы',3,{mana:3,aim:'enemyRow',text:'Наносит существам вражеского ряда 1 урон. Раненым — 3.',effect:wound(1,3,'row')}),
 brida.unit('trail-captain','Предводительница дозора',4,{mana:4,attack:3,health:4,rush:true,text:'Натиск. После убийства в бою берёт карту.',abilities:[{on:'kill',effect:draw()}]}),
 legend('ssr10',{mana:7,attack:5,health:6,school:'steel',aim:'enemyUnit',text:'При выходе уничтожает раненое существо с 5 HP или меньше. Иначе наносит ему 3 урона. После убийства в бою берёт карту.',abilities:[{on:'deploy',effect:execute(5,3)},{on:'kill',effect:draw()}]}),
 safira.spell('sapphire-shard','Осколок сапфира',1,{mana:1,aim:'enemyUnit',text:'Наносит существу 1 урон. Если оно ранено — 3.',effect:wound(1,3)}),
 safira.unit('sapphire-scout','Сапфировая разведчица',2,{mana:2,attack:2,health:3,rush:true,text:'Натиск.',abilities:[]}),
 safira.spell('finish-strike','Сапфировое касание',3,{mana:3,aim:'enemyUnit',text:'Уничтожает раненое существо с 3 HP или меньше. Иначе наносит ему 2 урона.',effect:execute(3,2)}),
 safira.spell('sapphire-verdict','Сапфировый вердикт',4,{mana:3,text:'Наносит 1 урон всем вражеским существам. Раненым — 3.',effect:wound(1,3,'enemyUnits')}),
 legend('ssr12',{mana:6,attack:4,health:5,school:'steel',text:'При выходе призывает двух помощников 1/2. В конце хода даёт всем вашим механизмам +1/+1.',abilities:[{on:'deploy',effect:summon('copper-helper',2)},{on:'turnEnd',effect:mechBuff(1,1)}]}),
 tilda.spell('copper-kit','Медный помощник',1,{mana:1,text:'Призывает механизм 1/2.',effect:summon('copper-helper')}),
 tilda.unit('gear-servant','Шестерёнчатый слуга',2,{mana:2,attack:2,health:2,tribe:'mech',text:'Механизм. При выходе призывает помощника 1/2.',abilities:[{on:'deploy',effect:summon('copper-helper')}]}),
 tilda.spell('calibration','Калибровка',3,{mana:3,text:'Даёт вашим механизмам +1/+1. Берёт карту.',effect:sequence(mechBuff(1,1),draw())}),
 tilda.unit('clockwork-guardian','Часовой механизм',4,{mana:4,attack:3,health:5,taunt:true,tribe:'mech',text:'Механизм. Провокация. При гибели призывает помощника 1/2.',abilities:[{on:'death',effect:summon('copper-helper')}]}),
 legend('ssr15',{mana:6,attack:5,health:5,school:'fire',text:'При выходе призывает два дрона 2/1. После гибели вашего механизма наносит 2 урона случайному вражескому существу.',abilities:[{on:'deploy',effect:summon('spark-drone',2)},{on:'allyMechDied',effect:{kind:'randomDamage',amount:2}}]}),
 iskra.spell('spark-coil','Заводной дрон',1,{mana:1,text:'Призывает механизм 2/1.',effect:summon('spark-drone')}),
 iskra.unit('coil-bot','Катушечный робот',2,{mana:2,attack:2,health:3,tribe:'mech',text:'Механизм. При гибели наносит 1 урон случайному вражескому существу.',abilities:[{on:'death',effect:{kind:'randomDamage',amount:1}}]}),
 iskra.spell('overclock','Разгон',3,{mana:3,text:'Призывает дрон 2/1. Даёт всем вашим механизмам +2 к атаке.',effect:sequence(summon('spark-drone'),mechBuff(2,0))}),
 iskra.unit('reactor-golem','Реакторный голем',4,{mana:4,attack:3,health:5,tribe:'mech',text:'Механизм. При гибели наносит 1 урон всем вражеским существам.',abilities:[{on:'death',effect:{kind:'damageGroup',scope:'enemyUnits',amount:1}}]}),
 legend('ssr31',{mana:6,attack:4,health:6,armor:2,taunt:true,school:'arcane',text:'Провокация. 2 брони. Выжив после атаки врага, лечит себя на 2 и наносит нападавшему 1 урон.',abilities:[{on:'defended',effect:sequence({kind:'heal',source:true,amount:2},counter(1))}]}),
 drema.spell('restful-shield','Щит покоя',1,{mana:1,aim:'allyUnit',text:'Даёт вашему существу +2 HP и 1 броню.',effect:{kind:'buffStats',scope:'target',health:2,armor:1}}),
 drema.unit('counter-sentry','Дозорная сна',2,{mana:2,attack:2,health:3,taunt:true,text:'Провокация. Выжив после атаки врага, получает +1 к атаке.',abilities:[{on:'defended',effect:{kind:'buffAttack',amount:1}}]}),
 drema.spell('silent-rebuke','Тихий отпор',3,{mana:2,aim:'enemyUnit',text:'Наносит вражескому существу 2 урона. Даёт герою 1 броню.',effect:sequence(hit(2),armor(1))}),
 drema.unit('dream-guardian','Стражница снов',4,{mana:4,attack:3,health:5,taunt:true,text:'Провокация. Выжив после атаки врага, наносит нападавшему 2 урона.',abilities:[{on:'defended',effect:counter(2)}]}),
 legend('ssr37',{mana:7,attack:4,health:7,armor:1,taunt:true,school:'steel',text:'Провокация. 1 броня. При выходе даёт всем вашим существам 1 броню. Выжив после атаки врага, наносит нападавшему 3 урона.',abilities:[{on:'deploy',effect:{kind:'buffStats',scope:'allAllies',armor:1}},{on:'defended',effect:counter(3)}]}),
 petra.spell('mirror-shard','Зеркальный осколок',1,{mana:1,aim:'enemyUnit',text:'Наносит существу 1 урон. Даёт герою 2 брони.',effect:sequence(hit(1),armor(2))}),
 petra.unit('mirror-guard','Зеркальная стражница',2,{mana:2,attack:2,health:2,taunt:true,text:'Провокация. Выжив после атаки врага, наносит нападавшему 1 урон.',abilities:[{on:'defended',effect:counter(1)}]}),
 petra.spell('reflecting-ward','Отражающий оберег',3,{mana:3,aim:'allyUnit',text:'Даёт вашему существу +1/+1 и 2 брони.',effect:{kind:'buffStats',scope:'target',attack:1,health:1,armor:2}}),
 petra.unit('mirror-bastion','Зеркальный бастион',4,{mana:4,attack:3,health:4,armor:1,taunt:true,text:'Провокация. 1 броня. Выжив после атаки врага, наносит нападавшему 2 урона.',abilities:[{on:'defended',effect:counter(2)}]}),
 legend('ssr14',{mana:6,attack:4,health:6,school:'water',text:'При выходе призывает двух навигаторов 2/1. В конце хода даёт другим вашим существам в своём ряду +1/+1.',abilities:[{on:'deploy',effect:summon('map-sprite',2)},{on:'turnEnd',effect:rowBuff(1,1)}]}),
 odetta.spell('compass-route','Магический компас',1,{mana:1,text:'Призывает навигатора 2/1.',effect:summon('map-sprite')}),
 odetta.unit('chart-sailor','Штурман Одетты',2,{mana:2,attack:2,health:3,aim:'allyUnit',text:'При выходе перемещает выбранного союзника в другой ряд, если там есть место.',abilities:[{on:'deploy',effect:move()}]}),
 odetta.spell('tide-route','Морской маршрут',3,{mana:2,aim:'allyUnit',text:'Перемещает вашего союзника в другой ряд. Если удалось, даёт ему +2/+2.',effect:move({kind:'buffStats',scope:'target',attack:2,health:2})}),
 odetta.unit('navigation-guard','Хранительница курса',4,{mana:4,attack:3,health:4,text:'В конце хода даёт другим вашим существам в своём ряду +1 к атаке.',abilities:[{on:'turnEnd',effect:rowBuff(1,0)}]}),
 legend('ssr43',{mana:7,attack:4,health:6,school:'water',text:'При выходе призывает двух духов волны 1/3. В конце хода даёт другим вашим существам в своём ряду +1 HP и 1 броню.',abilities:[{on:'deploy',effect:summon('wave-sprite',2)},{on:'turnEnd',effect:rowBuff(0,1,1)}]}),
 elida.spell('tide-passage','Дух прилива',1,{mana:1,text:'Призывает духа волны 1/3.',effect:summon('wave-sprite')}),
 elida.unit('current-rider','Наездница течения',2,{mana:2,attack:2,health:3,aim:'allyUnit',text:'При выходе перемещает союзника в другой ряд. Если удалось, даёт ему 1 броню.',abilities:[{on:'deploy',effect:move({kind:'buffStats',scope:'target',armor:1})}]}),
 elida.spell('wave-lane','Попутное течение',3,{mana:3,aim:'allyUnit',text:'Даёт всем вашим существам в ряду выбранного союзника +1/+1.',effect:{kind:'buffStats',scope:'targetRow',attack:1,health:1}}),
 elida.spell('tidal-reversal','Обратный прилив',4,{mana:4,aim:'enemyRow',text:'Наносит 3 урона существам вражеского ряда. Даёт герою 1 броню.',effect:sequence({kind:'damageGroup',scope:'row',amount:3},armor(1))}),
]
export const v16Tokens:readonly UnitCard[]=[
 {id:'copper-helper',name:'Медный помощник',art:'copper-kit',type:'unit',rarity:'common',mana:1,attack:1,health:2,school:'steel',tribe:'mech',token:true,text:'Механизм.',abilities:[]},
 {id:'spark-drone',name:'Заводной дрон',art:'spark-coil',type:'unit',rarity:'common',mana:1,attack:2,health:1,school:'fire',tribe:'mech',token:true,text:'Механизм.',abilities:[]},
 {id:'map-sprite',name:'Навигатор',art:'compass-route',type:'unit',rarity:'common',mana:1,attack:2,health:1,school:'water',token:true,text:'',abilities:[]},
 {id:'wave-sprite',name:'Дух волны',art:'tide-passage',type:'unit',rarity:'common',mana:1,attack:1,health:3,school:'water',token:true,text:'',abilities:[]},
]
