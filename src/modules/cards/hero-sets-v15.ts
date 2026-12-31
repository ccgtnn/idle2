// V0.15: four new independently playable archetypes, shared effects and triggers.
import {legend,set,sequence} from './card-builders'
import type {Card,Effect,UnitCard} from './model'
import type {Hero} from '../../core/cast'
export const v15Ids=['ssr01','ssr04','ssr03','ssr32','ssr24','ssr22','ssr13','ssr49'] as const satisfies readonly Hero[]
const vesta=set('ssr01','steel'),ruta=set('ssr04','steel'),kaya=set('ssr03','nature'),plyuma=set('ssr32','nature')
const sana=set('ssr24','nature'),neris=set('ssr22','water'),maren=set('ssr13','arcane'),lumi=set('ssr49','arcane')
const equip=(card:string):Effect=>({kind:'equipWeapon',card})
const armor=(amount:number):Effect=>({kind:'buffStats',scope:'hero',armor:amount})
const draw=(count=1):Effect=>({kind:'draw',count})
const heal=(amount:number):Effect=>({kind:'heal',hero:true,amount})
const healGroup=(amount:number):Effect=>({kind:'healAllies',amount})
const summon=(card:string,count=1):Effect=>({kind:'summon',card,count})
const buff=(attack:number,health:number,scope:'allAllies'|'otherAllies'|'source'='allAllies'):Effect=>({kind:'buffStats',scope,attack,health})
const randomHit=(amount:number):Effect=>({kind:'randomDamage',amount})
export const v15Cards:readonly Card[]=[
 // Weapons: legendary cards equip their own unlocked-or-not weapon as an effect.
 legend('ssr01',{mana:6,attack:4,health:5,school:'steel',text:'При выходе экипирует лук 3/2. После атаки вашего героя наносит 2 урона случайному вражескому существу.',abilities:[{on:'deploy',effect:equip('vesta-bow')},{on:'heroAttacked',effect:randomHit(2)}]}),
 vesta.weapon('vesta-bow','Лук Весты',1,{mana:3,attack:3,durability:2,text:'Ваш герой получает оружие 3/2.'}),
 vesta.unit('shooting-post','Дозорная Весты',2,{mana:2,attack:2,health:3,text:'После атаки вашего героя получает +1 к атаке.',abilities:[{on:'heroAttacked',effect:{kind:'buffAttack',amount:1}}]}),
 vesta.spell('sharpen-arrow','Зачарованный болт',3,{mana:1,text:'Даёт вашему оружию +1 к атаке. Берёт карту.',effect:sequence({kind:'temperWeapon',attack:1},draw())}),
 vesta.spell('sniper-shot','Точный выстрел',4,{mana:3,aim:'enemyUnit',text:'Наносит существу 2 урона плюс атаку вашего оружия (до 6).',effect:{kind:'weaponDamage',base:2,cap:6}}),
 legend('ssr04',{mana:7,attack:5,health:6,school:'steel',taunt:true,text:'Провокация. При выходе экипирует молот 3/3 и даёт герою 3 брони. После атаки героя даёт ему 2 брони.',abilities:[{on:'deploy',effect:sequence(equip('ruta-hammer'),armor(3))},{on:'heroAttacked',effect:armor(2)}]}),
 ruta.weapon('ruta-hammer','Молот Руты',1,{mana:4,attack:3,durability:3,text:'Ваш герой получает оружие 3/3.'}),
 ruta.unit('ram-squire','Оруженосица Руты',2,{mana:2,attack:2,health:3,text:'При выходе даёт вашему герою 2 брони.',abilities:[{on:'deploy',effect:armor(2)}]}),
 ruta.spell('impact-brace','Усиление рукояти',3,{mana:2,text:'Даёт герою 2 брони, а его оружию +1 прочность.',effect:sequence(armor(2),{kind:'temperWeapon',durability:1})}),
 ruta.spell('breach-shot','Ударная волна',4,{mana:4,aim:'enemyRow',text:'Наносит 2 урона существам вражеского ряда. Даёт герою 2 брони.',effect:sequence({kind:'damageGroup',scope:'row',amount:2},armor(2))}),
 // Wide boards: no new tribe or extra slots. Counting only surviving allied units.
 legend('ssr03',{mana:6,attack:4,health:4,school:'nature',text:'При выходе призывает трёх разведчиков 1/1. В конце хода даёт другим вашим существам +1 к атаке.',abilities:[{on:'deploy',effect:summon('wind-scout',3)},{on:'turnEnd',effect:buff(1,0,'otherAllies')}]}),
 kaya.spell('wing-scouts','Крылатый дозор',1,{mana:1,text:'Призывает двух воздушных разведчиков 1/1.',effect:summon('wind-scout',2)}),
 kaya.unit('sky-scout','Небесная разведчица',2,{mana:2,attack:2,health:2,text:'При выходе призывает разведчика 1/1.',abilities:[{on:'deploy',effect:summon('wind-scout')}]}),
 kaya.spell('wing-dive','Пике',3,{mana:3,aim:'enemyUnit',text:'Наносит существу 1 урон плюс 1 за каждое ваше существо (до 5).',effect:{kind:'swarmDamage',scope:'target',base:1,cap:5}}),
 kaya.spell('sky-formation','Воздушный строй',4,{mana:4,text:'Призывает разведчика 1/1. Даёт всем вашим существам +1/+1.',effect:sequence(summon('wind-scout'),buff(1,1))}),
 legend('ssr32',{mana:6,attack:4,health:6,school:'nature',text:'При выходе призывает двух фей 1/2. В конце хода лечит ваших существ на 1 и даёт другим +0/+1.',abilities:[{on:'deploy',effect:summon('grove-spirit',2)},{on:'turnEnd',effect:sequence(healGroup(1),buff(0,1,'otherAllies'))}]}),
 plyuma.spell('fairy-basket','Лесная корзинка',1,{mana:1,text:'Призывает фею 1/2.',effect:summon('grove-spirit')}),
 plyuma.unit('grove-sprite','Хранительница рощи',2,{mana:2,attack:2,health:2,text:'При гибели призывает фею 1/2.',abilities:[{on:'death',effect:summon('grove-spirit')}]}),
 plyuma.spell('grove-rally','Праздник рощи',3,{mana:3,text:'Даёт всем вашим существам +1/+1.',effect:buff(1,1)}),
 plyuma.spell('feather-storm','Перьевой вихрь',4,{mana:4,aim:'enemyRow',text:'Наносит существам выбранного ряда 1 урон плюс 1 за каждое ваше существо (до 4).',effect:{kind:'swarmDamage',scope:'row',base:1,cap:4}}),
 // Restoration: a trigger fires once per character actually restored, not overheal.
 legend('ssr24',{mana:7,attack:4,health:6,school:'nature',text:'При выходе лечит героя и всех ваших существ на 3. Когда союзник восстанавливает здоровье, получает +1/+1.',abilities:[{on:'deploy',effect:sequence(heal(3),healGroup(3))},{on:'allyHealed',effect:buff(1,1,'source')}]}),
 sana.spell('lotus-elixir','Лотосовый эликсир',1,{mana:1,aim:'allyCharacter',text:'Лечит союзного героя или существо на 3.',effect:{kind:'heal',amount:3}}),
 sana.unit('lotus-medic','Послушница лотоса',2,{mana:2,attack:2,health:3,text:'При выходе лечит вашего героя на 2.',abilities:[{on:'deploy',effect:heal(2)}]}),
 sana.spell('lotus-renewal','Обновление лотоса',3,{mana:3,text:'Лечит вашего героя и всех ваших существ на 2.',effect:sequence(heal(2),healGroup(2))}),
 sana.unit('petal-warden','Лотосовый оберег',4,{mana:4,attack:3,health:5,text:'В конце вашего хода лечит ваших существ на 1.',abilities:[{on:'turnEnd',effect:healGroup(1)}]}),
 legend('ssr22',{mana:6,attack:4,health:6,school:'water',text:'При выходе лечит героя на 5, а существ на 2. Когда союзник восстанавливает здоровье, наносит 1 урон случайному врагу-существу.',abilities:[{on:'deploy',effect:sequence(heal(5),healGroup(2))},{on:'allyHealed',effect:randomHit(1)}]}),
 neris.spell('pearl-remedy','Жемчужина спасения',1,{mana:1,text:'Лечит вашего героя на 3.',effect:heal(3)}),
 neris.unit('reef-medic','Рифовая спасательница',2,{mana:2,attack:2,health:3,aim:'allyCharacter',text:'При выходе лечит выбранного союзника на 2.',abilities:[{on:'deploy',effect:{kind:'heal',amount:2}}]}),
 neris.spell('healing-surf','Целебный прибой',3,{mana:3,text:'Лечит всех ваших существ на 3. Берёт карту.',effect:sequence(healGroup(3),draw())}),
 neris.spell('rescue-tide','Прилив спасения',4,{mana:4,text:'Лечит героя на 4, всех ваших существ на 2. Даёт герою 2 брони.',effect:sequence(heal(4),healGroup(2),armor(2))}),
 // Spell resonance: count spells actually cast this turn, including this spell.
 legend('ssr13',{mana:6,attack:4,health:5,school:'arcane',text:'При выходе берёт 2 карты. После каждого вашего заклинания наносит 1 урон всем вражеским существам.',abilities:[{on:'deploy',effect:draw(2)},{on:'spellPlayed',effect:{kind:'damageGroup',scope:'enemyUnits',amount:1}}]}),
 maren.spell('echo-note','Эхо ноты',1,{mana:1,text:'Берёт карту.',effect:draw()}),
 maren.unit('echo-adept','Ученица резонанса',2,{mana:2,attack:2,health:3,text:'После вашего заклинания получает +1 к атаке.',abilities:[{on:'spellPlayed',effect:{kind:'buffAttack',amount:1}}]}),
 maren.spell('sonic-wave','Звуковая волна',3,{mana:2,aim:'enemyUnit',text:'Наносит существу 1 урон плюс 1 за каждое ваше заклинание в этот ход (до 5).',effect:{kind:'resonanceDamage',scope:'target',base:1,cap:5}}),
 maren.spell('deep-chorus','Глубинный хор',4,{mana:4,aim:'enemyRow',text:'Наносит существам ряда 1 урон плюс 1 за каждое ваше заклинание в этот ход (до 4). Берёт карту.',effect:sequence({kind:'resonanceDamage',scope:'row',base:1,cap:4},draw())}),
 legend('ssr49',{mana:7,attack:4,health:6,school:'arcane',aim:'enemyRow',text:'При выходе наносит 3 урона вражескому ряду. После каждого вашего заклинания наносит 2 урона случайному вражескому существу.',abilities:[{on:'deploy',effect:{kind:'damageGroup',scope:'row',amount:3}},{on:'spellPlayed',effect:randomHit(2)}]}),
 lumi.spell('spark-droplet','Капля искры',1,{mana:1,aim:'enemyUnit',text:'Наносит существу 1 урон. Берёт карту.',effect:sequence({kind:'damage',amount:1},draw())}),
 lumi.unit('arc-jelly','Искрящаяся медуза',2,{mana:2,attack:2,health:3,text:'После вашего заклинания наносит 1 урон случайному вражескому существу.',abilities:[{on:'spellPlayed',effect:randomHit(1)}]}),
 lumi.spell('chain-spark','Цепная искра',3,{mana:3,aim:'enemyRow',text:'Наносит существам выбранного ряда 1 урон плюс 1 за каждое ваше заклинание в этот ход (до 3).',effect:{kind:'resonanceDamage',scope:'row',base:1,cap:3}}),
 lumi.spell('storm-pulse','Импульс грозы',4,{mana:4,text:'Наносит всем вражеским существам 1 урон плюс 1 за каждое ваше заклинание в этот ход (до 4).',effect:{kind:'resonanceDamage',scope:'enemyUnits',base:1,cap:4}}),
]
export const v15Tokens:readonly UnitCard[]=[
 {id:'wind-scout',name:'Воздушный разведчик',art:'wing-scouts',type:'unit',rarity:'common',mana:1,attack:1,health:1,school:'nature',token:true,text:'',abilities:[]},
 {id:'grove-spirit',name:'Фея рощи',art:'fairy-basket',type:'unit',rarity:'common',mana:1,attack:1,health:2,school:'nature',token:true,text:'',abilities:[]},
]
