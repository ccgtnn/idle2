// First half of the final SR reward, and independent fifth-star SSR options.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const rayna=set('tiger','steel'),estel=set('ssr09','water')
const dara=set('ssr18','steel'),numa=set('ssr40','nature')
const freya=set('ssr06','steel'),lucetta=set('ssr29','arcane')
const eira=set('wolf','steel'),velma=set('sr03','ice'),silva=set('sr05','water')
const brina=set('sr06','nature'),lissa=set('fox','nature'),elyria=set('sr12','arcane')
const draw=(count=1):Effect=>({kind:'draw',count})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const summon=(card:string):Effect=>({kind:'summon',card,count:1})

export const v24Cards:readonly Card[]=[
 // Tempo: actual combat, not an extra unrestricted hero attack.
 rayna.unit('vanguard-tiger','Тигр авангарда',5,{mana:5,attack:4,health:4,rush:true,text:'Натиск. Первое убийство в ваш ход: +1 к атаке и ещё одна атака по существу.',abilities:[{on:'kill',effect:{kind:'hunt',amount:1}}]}),
 estel.unit('coral-duelist','Коралловый дуэлянт',5,{mana:4,attack:3,health:4,rush:true,text:'Натиск. При атаке существа: +1 к атаке до конца хода. После убийства получает 1 броню.',abilities:[{on:'attackUnit',effect:{kind:'buffAttack',amount:1,temporary:true}},{on:'kill',effect:{kind:'buffStats',scope:'source',armor:1}}]}),
 // Totem engine: a capped payoff and mixed defensive/healing summons.
 dara.unit('thunder-totem','Тотем раскатов',5,{mana:4,attack:2,health:4,tribe:'totem',text:'Тотем. В конце хода: случайному существу врага 1 урон за каждый ваш тотем (до 3).',abilities:[{on:'turnEnd',effect:{kind:'totemDamage',scope:'randomEnemy',base:0,cap:3}}]}),
 numa.spell('ancestor-circle','Круг предков',5,{mana:4,text:'Призывает тотем 0/3 с провокацией и тотем 1/2, лечащий героя на 1 в конце хода. Всем вашим тотемам +1 к здоровью.',effect:sequence(summon('ancient-totem'),summon('healing-totem'),{kind:'buffStats',scope:'totems',health:1})}),
 // Hand support: new alternatives without requiring the partnered legendary.
 freya.spell('rally-campfire','Костёр сбора',5,{mana:4,text:'Берёт две карты. Даёт всем существам в вашей руке +1 к атаке.',effect:sequence(draw(2),{kind:'buffHand',scope:'allUnits',attack:1})}),
 lucetta.unit('light-conduit','Световой проводник',5,{mana:4,attack:3,health:4,text:'При выходе: случайному существу в руке +0/+2. После розыгрыша вами усиленного в руке существа получает оберег.',abilities:[{on:'deploy',effect:{kind:'buffHand',scope:'randomUnit',health:2}},{on:'empoweredPlayed',effect:{kind:'grantWard',scope:'source'}}]}),
 // Final epic SR unlocks: a distinct utility option for each theme.
 eira.spell('shield-formation','Щитовой строй',4,{mana:3,aim:'allyUnit',text:'Даёт всем союзным существам в выбранном ряду +1 к здоровью и 2 брони.',effect:{kind:'buffStats',scope:'targetRow',health:1,armor:2}}),
 velma.unit('snow-owl','Снежная сова',4,{mana:4,attack:3,health:3,aim:'enemyUnit',text:'При выходе замораживает врага. Если он уже заморожен, наносит 3 урона вместо этого.',abilities:[{on:'deploy',effect:{kind:'freezeOrDamage',amount:3}}]}),
 silva.spell('navigator-log','Штурманский журнал',4,{mana:3,text:'Берёт две карты. Даёт вашему герою 1 броню.',effect:sequence(draw(2),armor(1))}),
 brina.spell('marsh-haze','Болотная дымка',4,{mana:3,text:'Накладывает яд 1 на всех вражеских существ. Берёт карту.',effect:sequence({kind:'poison',scope:'enemyUnits',amount:1},draw())}),
 lissa.unit('fox-spirit','Дух лисицы',4,{mana:4,attack:3,health:4,text:'При выходе лечит всех ваших существ на 2 и вашего героя на 1.',abilities:[{on:'deploy',effect:sequence({kind:'healAllies',amount:2},healHero(1))}]}),
 elyria.spell('moon-veil','Лунная вуаль',4,{mana:4,text:'Даёт оберег всем вашим раненым существам и 3 брони вашему герою.',effect:sequence({kind:'grantWard',scope:'allAllies',woundedOnly:true},armor(3))}),
]
