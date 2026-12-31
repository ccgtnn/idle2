// Complete SR progression, and another three independent fifth-star SSR pairs.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const lota=set('ssr39','shadow'),kitsuna=set('ssr47','fire')
const vesta=set('ssr01','steel'),ruta=set('ssr04','steel')
const kaya=set('ssr03','nature'),plyuma=set('ssr32','nature')
const sevra=set('sr02','nature'),rivena=set('sr04','steel'),yasna=set('sr08','nature')
const melissa=set('sr09','nature'),tasya=set('sr10','shadow'),niveya=set('sr11','water')
const draw=(count=1):Effect=>({kind:'draw',count})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})

export const v25Cards:readonly Card[]=[
 // Sacrificing is explicit, not any ordinary death.
 lota.unit('soul-vessel','Сосуд душ',5,{mana:4,attack:2,health:5,text:'После вашей жертвы получает +1/+1 и лечит вашего героя на 1.',abilities:[{on:'allySacrificed',effect:sequence({kind:'buffStats',scope:'source',attack:1,health:1},healHero(1))}]}),
 kitsuna.spell('spirit-campfire','Костёр духов',5,{mana:2,aim:'allyUnit',text:'Жертвует союзным существом. Призывает до двух лисьих духов 1/2 на свободные места. Берёт карту.',effect:{kind:'sacrifice',scope:'target',then:sequence(summon('fox-wisp',2),draw())}}),
 // Weapons: independent alternative weapon; useful body even without a weapon.
 vesta.weapon('moon-crossbow','Лунный арбалет',5,{mana:4,attack:4,durability:2,text:'Ваш герой получает оружие 4/2.'}),
 ruta.unit('garrison-smith','Кузнец гарнизона',5,{mana:4,attack:3,health:4,text:'При выходе даёт вашему герою 3 брони и его оружию +1 прочность.',abilities:[{on:'deploy',effect:sequence(armor(3),{kind:'temperWeapon',durability:1})}]}),
 // Swarm options rely on the existing eight slots and token pool.
 kaya.unit('dawn-falcon','Сокол рассвета',5,{mana:3,attack:2,health:3,text:'При гибели призывает двух воздушных разведчиков 1/1.',abilities:[{on:'death',effect:summon('wind-scout',2)}]}),
 plyuma.spell('grove-wings','Крылья рощи',5,{mana:4,text:'Призывает двух фей 1/2. Лечит всех ваших существ на 2.',effect:sequence(summon('grove-spirit',2),{kind:'healAllies',amount:2})}),
 // Final epic SR rewards.
 sevra.unit('pack-leader','Вожак стаи',4,{mana:4,attack:3,health:4,rush:true,text:'Натиск. После убийства даёт другим союзникам в своём ряду +1 к атаке.',abilities:[{on:'kill',effect:{kind:'buffStats',scope:'otherSourceRow',attack:1}}]}),
 rivena.spell('steel-rift','Разлом стали',4,{mana:2,aim:'enemyUnit',text:'Снимает броню с выбранного врага, затем наносит ему 3 урона.',effect:sequence({kind:'stripArmor',scope:'target'},{kind:'damage',amount:3})}),
 yasna.spell('herbal-charm','Травяной оберег',4,{mana:4,text:'Воскрешает случайного союзника за 3 маны или дешевле, без эффекта выхода. Лечит героя на 3.',effect:sequence({kind:'revive',count:1,maxMana:3},healHero(3))}),
 melissa.spell('honey-pantry','Медовая кладовая',4,{mana:4,text:'Берёт две карты. Даёт всем существам в вашей руке +0/+1. Лечит героя на 2.',effect:sequence(draw(2),{kind:'buffHand',scope:'allUnits',health:1},healHero(2))}),
 tasya.secret('ambush-haze','Туман засады',4,{mana:2,trigger:'enemyUnitPlayed',text:'Секрет: после выхода существа врага снижает его атаку на 2 и замораживает его.',effect:sequence({kind:'weaken',scope:'target',amount:2},{kind:'freeze'})}),
 niveya.spell('spring-waterfall','Родниковый водопад',4,{mana:4,text:'Лечит всех ваших существ на 3 и даёт вашему герою 3 брони.',effect:sequence({kind:'healAllies',amount:3},armor(3))}),
]
