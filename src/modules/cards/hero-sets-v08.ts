// V0.8: seven self-contained star-unlock packages. All behavior uses shared effects.
import type {Card,UnitCard} from './model'
import {legend,set,sequence,unique} from './card-builders'
const juna=set('ssr36','shadow'),viola=set('ssr16','arcane'),zora=set('ssr20','arcane'),renata=set('ssr30','shadow'),beata=set('ssr25','nature'),greta=set('ssr33','steel'),iva=set('ssr27','nature')
export const violaSecrets=['mirror-wall','broken-reflection','illusion-hall'] as const

export const v08Legends:readonly UnitCard[]=[
 legend('ssr36',{mana:6,attack:4,health:6,school:'shadow',tribe:'cultist',text:'Культист. При выходе: два культиста 1/1 и 1 урон всем существам врага. +1 урон за каждых двух погибших союзных культистов (до 4).',abilities:[{on:'deploy',effect:sequence({kind:'summon',card:'cultist-echo',count:2},{kind:'cultistDamage',scope:'enemyUnits',base:1,step:2,cap:4})}]}),
 legend('ssr16',{mana:6,attack:4,health:5,school:'arcane',text:'При выходе: до двух разных случайных секретов Виолы. При раскрытии вашего секрета: добор и 1 урон случайному существу врага.',abilities:[{on:'deploy',effect:{kind:'armSecrets',cards:violaSecrets,count:2}},{on:'secretRevealed',effect:sequence({kind:'draw',count:1},{kind:'randomDamage',amount:1})}]}),
 legend('ssr20',{mana:7,attack:4,health:6,school:'arcane',text:'При выходе берёт две карты. Если исходная колода без повторов — наносит 3 урона всем существам врага.',abilities:[{on:'deploy',effect:sequence({kind:'draw',count:2},unique({kind:'damageGroup',scope:'enemyUnits',amount:3}))}]}),
 legend('ssr30',{mana:7,attack:4,health:6,school:'shadow',text:'При выходе воскрешает двух союзников за 4 маны или дешевле и лечит героя на 3. В конце хода лечит всех союзных существ на 1.',abilities:[{on:'deploy',effect:sequence({kind:'revive',count:2,maxMana:4},{kind:'heal',hero:true,amount:3})},{on:'turnEnd',effect:{kind:'healAllies',amount:1}}]}),
 legend('ssr25',{mana:6,attack:4,health:6,school:'nature',text:'При выходе: +1 к максимуму маны, две пчелы 2/1. При 10 макс. маны после заклинания природы даёт другим союзным существам +1 к атаке.',abilities:[{on:'deploy',effect:sequence({kind:'increaseMana',amount:1},{kind:'summon',card:'honey-bee',count:2})},{on:'spellPlayed',school:'nature',effect:{kind:'buffStats',scope:'otherAllies',attack:1,minMana:10}}]}),
 legend('ssr33',{mana:7,attack:4,health:7,armor:3,taunt:true,school:'steel',text:'Провокация. 3 брони. При выходе: герою 5 брони. В конце хода: урон случайному существу врага, равный броне героя (до 4).',abilities:[{on:'deploy',effect:{kind:'buffStats',scope:'hero',armor:5}},{on:'turnEnd',effect:{kind:'armorDamage',scope:'randomEnemy',base:0,step:1,cap:4}}]}),
 legend('ssr27',{mana:6,attack:3,health:6,armor:2,taunt:true,school:'nature',text:'Провокация. 2 брони. При выходе даёт другим союзным существам 2 брони и герою 3 брони. В конце хода даёт герою 2 брони.',abilities:[{on:'deploy',effect:sequence({kind:'buffStats',scope:'otherAllies',armor:2},{kind:'buffStats',scope:'hero',armor:3})},{on:'turnEnd',effect:{kind:'buffStats',scope:'hero',armor:2}}]}),
]
export const v08Cards:readonly Card[]=[
 // Джуна / Вейра: дешёвые культисты и мощный урон после потерь.
 juna.spell('oath-candle','Свеча обета',1,{mana:1,text:'Призывает культиста 1/1. Берёт карту.',effect:sequence({kind:'summon',card:'cultist-echo',count:1},{kind:'draw',count:1})}),
 juna.unit('veil-chorister','Певчая завесы',2,{mana:2,attack:2,health:3,tribe:'cultist',text:'Культист. При гибели берёт карту.',abilities:[{on:'death',effect:{kind:'draw',count:1}}]}),
 juna.spell('oath-ash','Прах обета',3,{mana:3,aim:'enemyUnit',text:'Наносит существу 3 урона, +1 за каждых двух погибших союзных культистов (до 6).',effect:{kind:'cultistDamage',scope:'target',base:3,step:2,cap:6}}),
 juna.unit('veil-confessor','Исповедница',4,{mana:4,attack:3,health:4,tribe:'cultist',text:'Культист. При выходе призывает культиста 1/1 и лечит героя на 2.',abilities:[{on:'deploy',effect:sequence({kind:'summon',card:'cultist-echo',count:1},{kind:'heal',hero:true,amount:2})}]}),
 // Виола / Мокка: совершенно другие секреты, тот же единый механизм.
 viola.secret('mirror-wall','Зеркальная стена',1,{mana:2,trigger:'heroAttackedByUnit',text:'Секрет: когда существо атакует вашего героя, даёт герою 3 брони до удара.',effect:{kind:'buffStats',scope:'hero',armor:3}}),
 viola.secret('broken-reflection','Разбитое отражение',2,{mana:3,trigger:'enemyUnitPlayed',text:'Секрет: после выхода существа врага возвращает его владельцу в руку.',effect:{kind:'bounce'}}),
 viola.unit('mirage-mage','Миражистка',3,{mana:3,attack:3,health:4,text:'При выходе устанавливает секрет «Зеркальная стена», если это возможно.',abilities:[{on:'deploy',effect:{kind:'armSecrets',cards:['mirror-wall'],count:1}}]}),
 viola.secret('illusion-hall','Зал иллюзий',4,{mana:3,trigger:'enemySpellPlayed',requiresSpace:true,text:'Секрет: после заклинания врага, если есть место, призывает две иллюзии 2/1.',effect:{kind:'summon',card:'mirror-wraith',count:2}}),
 // Зора / Тайра: бонусы за начальный уникальный состав.
 zora.spell('analytic-lens','Линза анализа',1,{mana:1,text:'Берёт карту. Если исходная колода без повторов — даёт герою 2 брони.',effect:sequence({kind:'draw',count:1},unique({kind:'buffStats',scope:'hero',armor:2}))}),
 zora.unit('archive-sentinel','Стражница архива',2,{mana:2,attack:2,health:3,text:'При выходе получает +1/+1, если исходная колода без повторов.',abilities:[{on:'deploy',effect:unique({kind:'buffStats',scope:'source',attack:1,health:1})}]}),
 zora.spell('prism-calculation','Расчёт призмой',3,{mana:3,aim:'enemyUnit',text:'Наносит существу 3 урона. Если исходная колода без повторов — ещё 2 урона.',effect:sequence({kind:'damage',amount:3},unique({kind:'damage',amount:2}))}),
 zora.spell('perfect-formula','Точная формула',4,{mana:4,text:'Лечит героя на 4. Если исходная колода без повторов — наносит 2 урона всем существам врага.',effect:sequence({kind:'heal',hero:true,amount:4},unique({kind:'damageGroup',scope:'enemyUnits',amount:2}))}),
 // Рената / Оникс: восстанавливает павших и поддерживает поле.
 renata.spell('suture-charm','Нить жизни',1,{mana:1,aim:'allyCharacter',text:'Лечит союзника на 3 и берёт карту.',effect:sequence({kind:'heal',amount:3},{kind:'draw',count:1})}),
 renata.unit('ward-assistant','Сестра милосердия',2,{mana:2,attack:2,health:2,text:'При гибели призывает духа жизни 1/2.',abilities:[{on:'death',effect:{kind:'summon',card:'medical-wisp',count:1}}]}),
 renata.spell('return-sigil','Знак возвращения',3,{mana:3,text:'Воскрешает случайного союзника за 2 маны или дешевле. Лечит героя на 2.',effect:sequence({kind:'revive',maxMana:2},{kind:'heal',hero:true,amount:2})}),
 renata.unit('life-reclaimer','Возвращающая жизнь',4,{mana:4,attack:3,health:4,text:'При гибели воскрешает случайного союзника за 2 маны или дешевле.',abilities:[{on:'death',effect:{kind:'revive',maxMana:2}}]}),
 // Беата / Флора: рамп, широкое поле и усиление в поздней игре.
 beata.spell('golden-nectar','Золотой нектар',1,{mana:1,aim:'allyUnit',text:'Даёт союзному существу +1/+1. Лечит вашего героя на 2.',effect:sequence({kind:'buffStats',scope:'target',attack:1,health:1},{kind:'heal',hero:true,amount:2})}),
 beata.spell('honey-harvest','Медовый урожай',2,{mana:2,text:'Увеличивает максимум маны на 1 (до 10).',effect:{kind:'increaseMana',amount:1}}),
 beata.unit('apiary-keeper','Стражница пасеки',3,{mana:3,attack:2,health:4,text:'При выходе призывает пчелу 2/1.',abilities:[{on:'deploy',effect:{kind:'summon',card:'honey-bee',count:1}}]}),
 beata.spell('swarm-blessing','Благословение роя',4,{mana:4,text:'Даёт союзным существам +2 к здоровью. При 8 макс. маны или больше — ещё +1 к атаке.',effect:sequence({kind:'buffStats',scope:'allAllies',health:2},{kind:'buffStats',scope:'allAllies',attack:1,minMana:8})}),
 // Грета / Ива: броня, провокация и контратака от брони героя.
 greta.spell('iron-pact','Железный обет',1,{mana:1,text:'Даёт вашему герою 3 брони.',effect:{kind:'buffStats',scope:'hero',armor:3}}),
 greta.weapon('fortress-mace','Булава крепости',2,{mana:2,attack:2,durability:2,text:'Оружие. Герой может атаковать, теряя 1 прочность за удар.'}),
 greta.unit('bastion-guard','Стражница бастиона',3,{mana:3,attack:2,health:4,armor:2,taunt:true,text:'Провокация. 2 брони.',abilities:[]}),
 greta.spell('shield-wave','Щитовая волна',4,{mana:4,aim:'enemyUnit',text:'Наносит существу 2 урона плюс броня вашего героя (до 6 урона). Броня не тратится.',effect:{kind:'armorDamage',scope:'target',base:2,step:1,cap:6}}),
 iva.spell('jade-ward','Нефритовый оберег',1,{mana:1,aim:'allyCharacter',text:'Даёт союзнику 2 брони.',effect:{kind:'buffStats',scope:'target',armor:2}}),
 iva.unit('ward-weaver','Плетельщица оберегов',2,{mana:2,attack:2,health:2,aim:'allyCharacter',text:'При выходе даёт выбранному союзнику 2 брони.',abilities:[{on:'deploy',effect:{kind:'buffStats',scope:'target',armor:2}}]}),
 iva.unit('living-bark','Живая кора',3,{mana:3,attack:2,health:4,armor:2,taunt:true,text:'Провокация. 2 брони. При гибели даёт герою 2 брони.',abilities:[{on:'death',effect:{kind:'buffStats',scope:'hero',armor:2}}]}),
 iva.spell('shelter-circle','Круг защиты',4,{mana:4,text:'Даёт всем союзным существам 2 брони и вашему герою 3 брони.',effect:sequence({kind:'buffStats',scope:'allAllies',armor:2},{kind:'buffStats',scope:'hero',armor:3})}),
]
export const v08Tokens:readonly UnitCard[]=[
 {id:'mirror-wraith',name:'Иллюзия',art:'illusion-hall',rarity:'common',type:'unit',school:'arcane',mana:1,attack:2,health:1,text:'Призванное существо.',token:true,abilities:[]},
 {id:'medical-wisp',name:'Дух жизни',art:'ward-assistant',rarity:'common',type:'unit',school:'shadow',mana:1,attack:1,health:2,text:'Призванное существо.',token:true,abilities:[]},
 {id:'honey-bee',name:'Пчела',art:'swarm-blessing',rarity:'common',type:'unit',school:'nature',mana:1,attack:2,health:1,text:'Призванное существо.',token:true,abilities:[]},
]
