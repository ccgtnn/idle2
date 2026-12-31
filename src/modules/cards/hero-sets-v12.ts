// Four independent archetypes. All rules go through the shared effect/trigger system.
import type {Card,Effect,UnitCard} from './model'
import {legend,set,sequence} from './card-builders'
const yuna=set('ssr07','nature'),niksa=set('ssr05','shadow'),dara=set('ssr18','steel'),numa=set('ssr40','nature')
const freya=set('ssr06','steel'),lucetta=set('ssr29','arcane'),lota=set('ssr39','shadow'),kitsuna=set('ssr47','fire')
const poison=(amount:number,scope:'target'|'enemyUnits'='target'):Effect=>({kind:'poison',scope,amount})
const hand=(attack:number,health:number,scope:'randomUnit'|'allUnits'='randomUnit'):Effect=>({kind:'buffHand',scope,attack,health})
const totems=(attack:number,health:number):Effect=>({kind:'buffStats',scope:'totems',attack,health})
const sacrifice=(then?:Effect,scope:'target'|'weakestOther'='target'):Effect=>({kind:'sacrifice',scope,then})
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})
const draw=(count=1):Effect=>({kind:'draw',count})
const heal=(amount:number):Effect=>({kind:'heal',hero:true,amount})

export const v12Legends:readonly UnitCard[]=[
 legend('ssr07',{mana:6,attack:4,health:6,school:'nature',text:'При выходе: яд 2 всем существам врага. После урона существу в бою накладывает яд 2.',abilities:[{on:'deploy',effect:poison(2,'enemyUnits')},{on:'damageDealt',effect:poison(2)}]}),
 legend('ssr05',{mana:7,attack:4,health:6,school:'shadow',text:'При выходе: 2 урона всем существам врага и яд 2 выжившим. В конце хода наносит 1 урон отравленным врагам.',abilities:[{on:'deploy',effect:sequence({kind:'damageGroup',scope:'enemyUnits',amount:2},poison(2,'enemyUnits'))},{on:'turnEnd',effect:{kind:'damageGroup',scope:'enemyUnits',amount:1,poisonedOnly:true}}]}),
 legend('ssr18',{mana:7,attack:4,health:6,school:'steel',text:'При выходе: два каменных тотема 0/3 с провокацией. Даёт всем вашим тотемам +2/+1.',abilities:[{on:'deploy',effect:sequence(summon('ancient-totem',2),totems(2,1))}]}),
 legend('ssr40',{mana:7,attack:4,health:6,school:'nature',text:'При выходе: два тотема покоя 1/2, затем всем вашим тотемам +1/+2. В конце хода: случайному существу врага 1 урон за тотем (до 4).',abilities:[{on:'deploy',effect:sequence(summon('healing-totem',2),totems(1,2))},{on:'turnEnd',effect:{kind:'totemDamage',scope:'randomEnemy',base:0,cap:4}}]}),
 legend('ssr06',{mana:7,attack:4,health:5,school:'steel',text:'При выходе: берёт две карты и даёт всем существам в руке +2/+2. В конце хода: случайному существу в руке +1/+1.',abilities:[{on:'deploy',effect:sequence(draw(2),hand(2,2,'allUnits'))},{on:'turnEnd',effect:hand(1,1)}]}),
 legend('ssr29',{mana:7,attack:4,health:6,school:'arcane',text:'При выходе: берёт 2 карты, даёт существам в руке +1/+2. После розыгрыша вами усиленного в руке существа лечит героя на 2.',abilities:[{on:'deploy',effect:sequence(draw(2),hand(1,2,'allUnits'))},{on:'empoweredPlayed',effect:heal(2)}]}),
 legend('ssr39',{mana:7,attack:4,health:6,school:'shadow',text:'При выходе: два духа 1/1; жертвует слабейшим другим союзником: 3 урона всем существам врага. В конце хода призывает духа 1/1.',abilities:[{on:'deploy',effect:sequence(summon('bound-spirit',2),sacrifice({kind:'damageGroup',scope:'enemyUnits',amount:3},'weakestOther'))},{on:'turnEnd',effect:summon('bound-spirit')}]}),
 legend('ssr47',{mana:7,attack:4,health:6,school:'fire',text:'При выходе: два лисьих духа 1/2, жертвует слабейшим другим союзником. После вашей жертвы получает +1/+1 и наносит герою врага 2 урона.',abilities:[{on:'deploy',effect:sequence(summon('fox-wisp',2),sacrifice(undefined,'weakestOther'))},{on:'allySacrificed',effect:sequence({kind:'buffStats',scope:'source',attack:1,health:1},{kind:'damageGroup',scope:'enemyHero',amount:2})}]}),
]
export const v12Cards:readonly Card[]=[
 // Poison: 5-stack cap, ticks on the poisoned unit's owner's end of turn.
 yuna.spell('venom-drop','Капля яда',1,{mana:1,aim:'enemyUnit',text:'Накладывает яд 2 на вражеское существо. Берёт карту.',effect:sequence(poison(2),draw())}),
 yuna.spell('venom-dart','Ядовитый дротик',2,{mana:2,aim:'enemyUnit',text:'Наносит существу 2 урона. Накладывает яд 2.',effect:sequence({kind:'damage',amount:2},poison(2))}),
 yuna.unit('venom-viper','Алая гадюка',3,{mana:3,attack:2,health:3,rush:true,text:'Натиск. После урона существу в бою накладывает яд 2.',abilities:[{on:'damageDealt',effect:poison(2)}]}),
 yuna.spell('venom-wash','Ядовитый туман',4,{mana:3,text:'Наносит 1 урон всем существам врага и накладывает яд 2.',effect:sequence({kind:'damageGroup',scope:'enemyUnits',amount:1},poison(2,'enemyUnits'))}),
 niksa.spell('night-venom','Ночной яд',1,{mana:1,aim:'enemyUnit',text:'Накладывает яд 1 на существо. Берёт карту.',effect:sequence(poison(1),draw())}),
 niksa.unit('night-striker','Сумеречная змея',2,{mana:2,attack:2,health:2,aim:'enemyUnit',text:'При выходе накладывает яд 2 на врага.',abilities:[{on:'deploy',effect:poison(2)}]}),
 niksa.spell('venom-rupture','Взрыв яда',3,{mana:3,aim:'enemyUnit',text:'Наносит 3 урона существу. Если оно отравлено — 5.',effect:{kind:'damage',amount:3,poisonedAmount:5}}),
 niksa.unit('night-assassin','Теневая диверсантка',4,{mana:4,attack:3,health:4,rush:true,text:'Натиск. После урона существу в бою накладывает яд 2.',abilities:[{on:'damageDealt',effect:poison(2)}]}),
 // Totems: regular board units; no separate slots or passive global aura.
 dara.unit('carved-idol','Каменный идол',1,{mana:1,attack:0,health:3,tribe:'totem',taunt:true,text:'Тотем. Провокация.',abilities:[]}),
 dara.unit('kyanite-totem','Тотем раскопок',2,{mana:2,attack:2,health:3,tribe:'totem',text:'Тотем. При выходе даёт вашему герою 2 брони.',abilities:[{on:'deploy',effect:{kind:'buffStats',scope:'hero',armor:2}}]}),
 dara.spell('ancient-inscription','Древняя руна',3,{mana:3,text:'Призывает каменный тотем 0/3 с провокацией. Даёт вашим тотемам +1/+1.',effect:sequence(summon('ancient-totem'),totems(1,1))}),
 dara.unit('relic-guardian','Хранитель руин',4,{mana:4,attack:3,health:4,text:'При выходе призывает каменный тотем 0/3 с провокацией.',abilities:[{on:'deploy',effect:summon('ancient-totem')}]}),
 numa.unit('quiet-totem','Тотем покоя',1,{mana:1,attack:0,health:2,tribe:'totem',text:'Тотем. В конце хода лечит вашего героя на 1.',abilities:[{on:'turnEnd',effect:heal(1)}]}),
 numa.unit('moss-idol','Мшистый идол',2,{mana:2,attack:2,health:3,tribe:'totem',text:'Тотем. При гибели лечит героя на 2.',abilities:[{on:'death',effect:heal(2)}]}),
 numa.spell('spirit-signal','Зов духов',3,{mana:3,text:'Призывает два тотема 1/2, каждый лечит вашего героя на 1 в конце хода.',effect:summon('healing-totem',2)}),
 numa.spell('earth-echo','Эхо земли',4,{mana:3,aim:'enemyUnit',text:'Наносит существу 2 урона плюс 1 за каждый ваш тотем (до 6).',effect:{kind:'totemDamage',scope:'target',base:2,cap:6}}),
 // Hand enhancement: only unit instances in the current hand, never the catalogue or deck.
 freya.spell('war-banner','Знамя вожака',1,{mana:1,text:'Берёт карту. Даёт случайному существу в руке +1/+1.',effect:sequence(draw(),hand(1,1))}),
 freya.unit('pride-recruit','Соратница Фреи',2,{mana:2,attack:2,health:2,text:'При выходе даёт случайному существу в руке +1/+1.',abilities:[{on:'deploy',effect:hand(1,1)}]}),
 freya.spell('war-drum','Барабан сбора',3,{mana:3,text:'Берёт карту. Даёт всем существам в руке +1/+1.',effect:sequence(draw(),hand(1,1,'allUnits'))}),
 freya.unit('vanguard-captain','Капитан авангарда',4,{mana:4,attack:3,health:4,rush:true,text:'Натиск. При выходе даёт случайному существу в руке +2/+2.',abilities:[{on:'deploy',effect:hand(2,2)}]}),
 lucetta.spell('starlight-thread','Нить звёзд',1,{mana:1,text:'Берёт карту. Даёт случайному существу в руке +0/+2.',effect:sequence(draw(),hand(0,2))}),
 lucetta.unit('energy-squire','Посланница света',2,{mana:2,attack:2,health:3,text:'При выходе лечит героя на 2 и даёт случайному существу в руке +0/+1.',abilities:[{on:'deploy',effect:sequence(heal(2),hand(0,1))}]}),
 lucetta.spell('radiant-gift','Дар сияния',3,{mana:3,text:'Даёт всем существам в руке +1/+1. Лечит героя на 2.',effect:sequence(hand(1,1,'allUnits'),heal(2))}),
 lucetta.unit('starward-sentinel','Звёздная стражница',4,{mana:4,attack:3,health:4,taunt:true,text:'Провокация. При выходе даёт случайному существу в руке +1/+2.',abilities:[{on:'deploy',effect:hand(1,2)}]}),
 // Sacrifices: explicit allied death, armor does not prevent it. Ordinary deaths do not trigger sacrifice listeners.
 lota.spell('binding-thread','Нить связи',1,{mana:1,text:'Призывает связанного духа 1/1.',effect:summon('bound-spirit')}),
 lota.unit('bound-acolyte','Связанная служительница',2,{mana:2,attack:2,health:2,text:'При гибели призывает связанного духа 1/1.',abilities:[{on:'death',effect:summon('bound-spirit')}]}),
 lota.spell('ritual-knot','Узел жертвы',3,{mana:2,aim:'allyUnit',text:'Жертвует выбранным союзным существом. Берёт 2 карты, лечит героя на 2.',effect:sacrifice(sequence(draw(2),heal(2)))}),
 lota.unit('soul-weaver','Ткачиха душ',4,{mana:4,attack:3,health:4,text:'При выходе призывает духа 1/1. При гибели берёт карту.',abilities:[{on:'deploy',effect:summon('bound-spirit')},{on:'death',effect:draw()}]}),
 kitsuna.spell('fox-lantern','Лисий фонарь',1,{mana:1,text:'Призывает лисьего духа 1/2.',effect:summon('fox-wisp')}),
 kitsuna.unit('ember-familiar','Огненный фамильяр',2,{mana:2,attack:2,health:2,text:'При гибели призывает лисьего духа 1/2.',abilities:[{on:'death',effect:summon('fox-wisp')}]}),
 kitsuna.spell('spirit-flame','Духовное пламя',3,{mana:3,aim:'allyUnit',text:'Жертвует выбранным союзным существом. Наносит 3 урона всем существам врага.',effect:sacrifice({kind:'damageGroup',scope:'enemyUnits',amount:3})}),
 kitsuna.unit('foxfire-priestess','Жрица лисьего огня',4,{mana:4,attack:3,health:4,text:'После вашей жертвы получает +2 к атаке и берёт карту.',abilities:[{on:'allySacrificed',effect:sequence({kind:'buffAttack',amount:2},draw())}]}),
]
export const v12Tokens:readonly UnitCard[]=[
 {id:'ancient-totem',name:'Каменный тотем',art:'carved-idol',rarity:'common',type:'unit',school:'steel',mana:1,attack:0,health:3,taunt:true,tribe:'totem',text:'Тотем. Провокация.',token:true,abilities:[]},
 {id:'healing-totem',name:'Тотем духа',art:'quiet-totem',rarity:'common',type:'unit',school:'nature',mana:1,attack:1,health:2,tribe:'totem',text:'Тотем. В конце хода лечит вашего героя на 1.',token:true,abilities:[{on:'turnEnd',effect:heal(1)}]},
 {id:'bound-spirit',name:'Связанный дух',art:'binding-thread',rarity:'common',type:'unit',school:'shadow',mana:1,attack:1,health:1,text:'Призванное существо.',token:true,abilities:[]},
 {id:'fox-wisp',name:'Лисий дух',art:'fox-lantern',rarity:'common',type:'unit',school:'fire',mana:1,attack:1,health:2,text:'Призванное существо.',token:true,abilities:[]},
]
