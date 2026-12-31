// V0.17: final six SSR, suppression, single-hit wards and mana recovery.
import {legend,set,sequence} from './card-builders'
import type {Card,Effect,UnitCard} from './model'
import type {Hero} from '../../core/cast'
export const v17Ids=['ssr17','ssr41','ssr21','ssr28','ssr19','ssr50'] as const satisfies readonly Hero[]
const nella=set('ssr17','arcane'),astraya=set('ssr41','arcane'),meilin=set('ssr21','nature'),kora=set('ssr28','water'),liora=set('ssr19','nature'),helga=set('ssr50','arcane')
const weaken=(amount:number,scope:'target'|'row'|'enemyUnits'='target'):Effect=>({kind:'weaken',scope,amount})
const weak=(amount:number,scope:'row'|'enemyUnits'|'randomWeak',maxAttack=2):Effect=>({kind:'weakDamage',scope,maxAttack,amount})
const ward=(scope:'source'|'target'|'allAllies'|'randomAlly',count=1,woundedOnly=false):Effect=>({kind:'grantWard',scope,count,woundedOnly})
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})
const healGroup=(amount:number):Effect=>({kind:'healAllies',amount})
const mana=(amount:number):Effect=>({kind:'restoreMana',amount})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const hit=(amount:number):Effect=>({kind:'damage',amount})
const draw=():Effect=>({kind:'draw',count:1})
export const v17Cards:readonly Card[]=[
 legend('ssr17',{mana:6,attack:4,health:5,school:'arcane',text:'При выходе снижает атаку всех врагов-существ на 2. В конце хода наносит 2 урона случайному врагу с атакой 2 или меньше.',abilities:[{on:'deploy',effect:weaken(2,'enemyUnits')},{on:'turnEnd',effect:weak(2,'randomWeak')}]}),
 nella.spell('balance-scale','Весы равновесия',1,{mana:1,aim:'enemyUnit',text:'Снижает атаку существа врага на 1 и наносит ему 1 урон.',effect:sequence(weaken(1),hit(1))}),
 nella.unit('balance-apprentice','Ученица равновесия',2,{mana:2,attack:2,health:3,aim:'enemyUnit',text:'При выходе снижает атаку вражеского существа на 1.',abilities:[{on:'deploy',effect:weaken(1)}]}),
 nella.spell('binding-rings','Кольца подчинения',3,{mana:3,aim:'enemyRow',text:'Снижает атаку существ вражеского ряда на 2 и наносит им 1 урон.',effect:sequence(weaken(2,'row'),{kind:'damageGroup',scope:'row',amount:1})}),
 nella.unit('violet-keeper','Дух равновесия',4,{mana:4,attack:3,health:4,text:'В конце хода наносит 2 урона случайному врагу-существу с атакой 2 или меньше.',abilities:[{on:'turnEnd',effect:weak(2,'randomWeak')}]}),
 legend('ssr41',{mana:7,attack:5,health:6,school:'arcane',text:'При выходе снижает атаку всех врагов-существ на 2. Затем наносит 3 урона всем врагам-существам с атакой 2 или меньше.',abilities:[{on:'deploy',effect:sequence(weaken(2,'enemyUnits'),weak(3,'enemyUnits'))}]}),
 astraya.spell('gravity-stone','Камень притяжения',1,{mana:1,aim:'enemyUnit',text:'Снижает атаку вражеского существа на 2.',effect:weaken(2)}),
 astraya.unit('star-fairy','Звёздная фея',2,{mana:2,attack:2,health:3,aim:'enemyUnit',text:'При выходе снижает атаку вражеского существа на 1.',abilities:[{on:'deploy',effect:weaken(1)}]}),
 astraya.spell('gravity-well','Колодец тяготения',3,{mana:3,aim:'enemyRow',text:'Снижает атаку существ вражеского ряда на 1. Наносит 2 урона тем из них, у кого атака 2 или меньше.',effect:sequence(weaken(1,'row'),weak(2,'row'))}),
 astraya.unit('astral-golem','Астральный голем',4,{mana:4,attack:3,health:5,taunt:true,text:'Провокация. При выходе снижает атаку всех вражеских существ на 1.',abilities:[{on:'deploy',effect:weaken(1,'enemyUnits')}]}),
 legend('ssr21',{mana:6,attack:4,health:5,school:'nature',ward:true,text:'Оберег. При выходе лечит ваших существ на 2 и даёт оберег случайному союзнику без него. В конце хода даёт оберег случайному раненому союзнику без него.',abilities:[{on:'deploy',effect:sequence(healGroup(2),ward('randomAlly'))},{on:'turnEnd',effect:ward('randomAlly',1,true)}]}),
 meilin.spell('jade-shell','Нефритовый покров',1,{mana:1,aim:'allyUnit',text:'Лечит вашего союзника на 1 и даёт ему оберег.',effect:sequence({kind:'heal',amount:1},ward('target'))}),
 meilin.unit('jade-herbalist','Нефритовая травница',2,{mana:2,attack:2,health:2,ward:true,text:'Оберег.',abilities:[]}),
 meilin.spell('sanctuary-dome','Купол святилища',3,{mana:3,text:'Лечит ваших существ на 2 и даёт оберег случайному союзнику без него.',effect:sequence(healGroup(2),ward('randomAlly'))}),
 meilin.unit('jade-protector','Стражница святилища',4,{mana:4,attack:3,health:4,taunt:true,ward:true,text:'Провокация. Оберег. В конце хода лечит себя на 1.',abilities:[{on:'turnEnd',effect:{kind:'heal',amount:1,source:true}}]}),
 legend('ssr28',{mana:7,attack:4,health:6,school:'water',text:'При выходе даёт оберег всем вашим существам. В конце хода даёт оберег случайному вашему существу без него.',abilities:[{on:'deploy',effect:ward('allAllies')},{on:'turnEnd',effect:ward('randomAlly')}]}),
 kora.spell('pearl-shell','Жемчужный дух',1,{mana:1,text:'Призывает жемчужного духа 1/1 с оберегом.',effect:summon('pearl-spirit')}),
 kora.unit('reef-attendant','Рифовая целительница',2,{mana:2,attack:2,health:2,aim:'allyUnit',text:'При выходе даёт оберег выбранному союзнику.',abilities:[{on:'deploy',effect:ward('target')}]}),
 kora.spell('opalescent-shell','Перламутровая раковина',3,{mana:3,aim:'allyUnit',text:'Даёт вашему существу +1/+1 и оберег.',effect:sequence({kind:'buffStats',scope:'target',attack:1,health:1},ward('target'))}),
 kora.spell('coral-refuge','Коралловое убежище',4,{mana:4,text:'Лечит ваших существ на 2 и даёт обереги до 2 случайным союзникам без оберега.',effect:sequence(healGroup(2),ward('randomAlly',2))}),
 legend('ssr19',{mana:6,attack:4,health:5,school:'nature',text:'При выходе восстанавливает 2 маны. После каждого вашего заклинания восстанавливает 1 ману.',abilities:[{on:'deploy',effect:mana(2)},{on:'spellPlayed',effect:mana(1)}]}),
 liora.spell('mana-vial','Флакон маны',1,{mana:1,text:'Восстанавливает 2 маны. Берёт карту.',effect:sequence(mana(2),draw())}),
 liora.unit('mana-gardener','Фея цветения',2,{mana:2,attack:2,health:3,text:'При выходе восстанавливает 1 ману.',abilities:[{on:'deploy',effect:mana(1)}]}),
 liora.spell('well-of-light','Источник света',3,{mana:3,text:'Призывает духа света 2/2 и восстанавливает 1 ману.',effect:sequence(summon('light-wisp'),mana(1))}),
 liora.unit('radiant-conductor','Проводница света',4,{mana:4,attack:3,health:4,text:'При выходе восстанавливает 2 маны.',abilities:[{on:'deploy',effect:mana(2)}]}),
 legend('ssr50',{mana:7,attack:5,health:6,school:'arcane',text:'При выходе восстанавливает 2 маны и даёт герою 2 брони. После розыгрыша вами другого существа восстанавливает 1 ману.',abilities:[{on:'deploy',effect:sequence(mana(2),armor(2))},{on:'unitPlayed',effect:mana(1)}]}),
 helga.spell('mana-crystal','Кристалл маны',1,{mana:1,text:'Восстанавливает 2 маны. Даёт вашему герою 2 брони.',effect:sequence(mana(2),armor(2))}),
 helga.unit('arcane-guard','Сумеречная стражница',2,{mana:2,attack:2,health:3,taunt:true,text:'Провокация. При выходе восстанавливает 1 ману.',abilities:[{on:'deploy',effect:mana(1)}]}),
 helga.spell('ley-lines','Поток эфира',3,{mana:3,aim:'enemyUnit',text:'Наносит вражескому существу 4 урона и восстанавливает 1 ману.',effect:sequence(hit(4),mana(1))}),
 helga.unit('arcane-sentinel','Эфирный часовой',4,{mana:4,attack:3,health:5,taunt:true,text:'Провокация. При выходе восстанавливает 2 маны.',abilities:[{on:'deploy',effect:mana(2)}]}),
]
export const v17Tokens:readonly UnitCard[]=[
 {id:'pearl-spirit',name:'Жемчужный дух',art:'pearl-shell',type:'unit',rarity:'common',school:'water',mana:1,attack:1,health:1,ward:true,token:true,text:'Оберег.',abilities:[]},
 {id:'light-wisp',name:'Дух света',art:'well-of-light',type:'unit',rarity:'common',school:'nature',mana:2,attack:2,health:2,token:true,text:'',abilities:[]},
]
