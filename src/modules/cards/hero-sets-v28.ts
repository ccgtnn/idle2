// Sixth-star options for six more independent paired archetypes.
// Existing effects, token pools, target scopes and trigger boundaries only.
import {set,sequence} from './card-builders'
import type {Card,Effect} from './model'

const onyx=set('ssr45','shadow'),renata=set('ssr30','shadow')
const flora=set('ssr23','nature'),beata=set('ssr25','nature')
const greta=set('ssr33','steel'),iva=set('ssr27','nature')
const rayna=set('tiger','steel'),estel=set('ssr09','water')
const yuna=set('ssr07','nature'),niksa=set('ssr05','shadow')
const dara=set('ssr18','steel'),numa=set('ssr40','nature')
const draw:Effect={kind:'draw',count:1}
const revive=(maxMana:number):Effect=>({kind:'revive',maxMana})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const healHero=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const summon=(card:string):Effect=>({kind:'summon',card,count:1})
const poison=(amount:number,scope:'target'|'enemyUnits'='target'):Effect=>({kind:'poison',scope,amount})

export const v28Cards:readonly Card[]=[
 // Death can only return eligible non-tokens; the raven is too expensive to return itself.
 onyx.unit('crypt-raven','Ворон склепа',6,{mana:5,attack:3,health:4,text:'При выходе берёт карту. При гибели воскрешает случайного союзника за 3 маны или дешевле. Без его эффекта выхода.',abilities:[{on:'deploy',effect:draw},{on:'death',effect:revive(3)}]}),
 renata.spell('life-reliquary','Реликварий жизни',6,{mana:5,text:'Воскрешает случайного союзника за 4 маны или дешевле, без эффекта выхода. Лечит всех ваших существ на 2.',effect:sequence(revive(4),{kind:'healAllies',amount:2})}),
 // Mana maximum and other-allies scopes are shared; no new passive auras.
 flora.unit('elder-root','Корень веков',6,{mana:4,attack:2,health:4,text:'При выходе призывает росток 1/2. При 10 макс. маны в конце хода даёт другим союзным существам +1 к атаке.',abilities:[{on:'deploy',effect:summon('spring-sprout')},{on:'turnEnd',effect:{kind:'buffStats',scope:'otherAllies',attack:1,minMana:10}}]}),
 beata.spell('amber-harvest','Янтарный урожай',6,{mana:3,text:'Увеличивает максимум маны на 1 (до 10). Призывает пчелу 2/1.',effect:sequence({kind:'increaseMana',amount:1},summon('honey-bee'))}),
 // Armor is granted before calculating the capped strike; it is not spent.
 greta.spell('bastion-shock','Удар бастиона',6,{mana:3,aim:'enemyUnit',text:'Даёт вашему герою 3 брони. Наносит существу 1 урон, +1 за каждые 2 брони вашего героя (до 5).',effect:sequence(armor(3),{kind:'armorDamage',scope:'target',base:1,step:2,cap:5})}),
 iva.unit('jade-bulwark','Нефритовый бастион',6,{mana:4,attack:2,health:5,armor:1,taunt:true,text:'Провокация. 1 броня. При выходе даёт другим союзным существам и вашему герою по 1 броне.',abilities:[{on:'deploy',effect:sequence({kind:'buffStats',scope:'otherAllies',armor:1},armor(1))}]}),
 // Rush allows only creature combat on the turn summoned. Kill rewards need real trades.
 rayna.unit('pride-standardbearer','Знаменосец прайда',6,{mana:4,attack:3,health:3,rush:true,text:'Натиск. После убийства в бою даёт другим союзным существам +1 к атаке.',abilities:[{on:'kill',effect:{kind:'buffStats',scope:'otherAllies',attack:1}}]}),
 estel.unit('reef-blademistress','Рифовая фехтовальщица',6,{mana:4,attack:3,health:4,rush:true,text:'Натиск. После убийства в бою лечит себя и вашего героя на 2.',abilities:[{on:'kill',effect:sequence({kind:'heal',source:true,amount:2},healHero(2))}]}),
 // Poison cap and decay stay engine-owned. The rain evaluates poison before adding more.
 yuna.unit('marsh-orchid','Болотная орхидея',6,{mana:4,attack:2,health:4,taunt:true,aim:'enemyUnit',text:'Провокация. При выходе накладывает яд 2 на врага. Выжив после атаки врага, накладывает на нападавшего яд 1.',abilities:[{on:'deploy',effect:poison(2)},{on:'defended',effect:poison(1)}]}),
 niksa.spell('obsidian-rain','Чёрный дождь',6,{mana:3,text:'Наносит 2 урона отравленным существам врага. Затем накладывает яд 1 на всех выживших существ врага.',effect:sequence({kind:'damageGroup',scope:'enemyUnits',amount:2,poisonedOnly:true},poison(1,'enemyUnits'))}),
 // Both totems count themselves, and function even as the only totem in a deck.
 dara.unit('lapis-idol','Лазурный идол',6,{mana:4,attack:3,health:4,tribe:'totem',aim:'enemyUnit',text:'Тотем. При выходе наносит выбранному существу 1 урон плюс 1 за каждый ваш тотем (до 4).',abilities:[{on:'deploy',effect:{kind:'totemDamage',scope:'target',base:1,cap:4}}]}),
 numa.unit('grove-idol','Идол священной рощи',6,{mana:4,attack:2,health:4,tribe:'totem',text:'Тотем. При выходе лечит вашего героя на 2 и даёт всем вашим тотемам +1 к атаке.',abilities:[{on:'deploy',effect:sequence(healHero(2),{kind:'buffStats',scope:'totems',attack:1})}]}),
]
