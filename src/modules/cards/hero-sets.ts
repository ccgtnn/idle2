import type {Card} from './model'
import {set,unique,sequence} from './card-builders'
const rayna=set('tiger','steel'),estel=set('ssr09','water'),celestia=set('cel','arcane'),flora=set('ssr23','nature'),roxana=set('ssr44','fire'),onyx=set('ssr45','shadow')
const sol=set('ssr35','ice'),tessa=set('ssr48','fire'),fibi=set('ssr38','arcane')
const veyra=set('ssr42','shadow'),mokka=set('ssr34','nature'),taira=set('ssr26','nature')
export const mokkaSecrets=['snare-thread','thorn-ambush','false-trail'] as const
export const heroSetCards:readonly Card[]=[
 // Райна: независимый пакет раннего натиска и охоты.
 rayna.unit('pride-scout','Разведчик прайда',1,{mana:1,attack:1,health:2,rush:true,text:'Натиск.',abilities:[]}),
 rayna.spell('predator-leap','Прыжок хищника',2,{mana:2,aim:'allyUnit',text:'Даёт союзному существу +2 к атаке и 2 брони.',effect:{kind:'buffStats',scope:'target',attack:2,armor:2}}),
 rayna.unit('pride-hunter','Охотница прайда',3,{mana:3,attack:3,health:3,rush:true,text:'Натиск. После убийства получает +1/+1.',abilities:[{on:'kill',effect:{kind:'buffStats',scope:'source',attack:1,health:1}}]}),
 rayna.spell('pack-strike','Охота стаи',4,{mana:4,aim:'enemyUnit',text:'Наносит 4 урона вражескому существу. Берёт карту.',effect:sequence({kind:'damage',amount:4},{kind:'draw',count:1})}),
 // Эстель: оружие, защита героя и выгодный размен.
 estel.weapon('coral-blade','Коралловый клинок',1,{mana:2,attack:2,durability:2,text:'Оружие. Герой может атаковать, теряя 1 прочность за удар.'}),
 estel.spell('tide-renewal','Живой прилив',2,{mana:2,aim:'allyCharacter',text:'Лечит союзника на 3 и даёт ему 1 броню.',effect:sequence({kind:'heal',amount:3},{kind:'buffStats',scope:'target',armor:1})}),
 estel.unit('reef-guard','Рифовая стражница',3,{mana:3,attack:2,health:4,armor:1,taunt:true,text:'Провокация. 1 броня.',abilities:[]}),
 estel.spell('tide-ward','Морской заслон',4,{mana:3,aim:'allyCharacter',text:'Даёт союзнику 4 брони. Берёт карту.',effect:sequence({kind:'buffStats',scope:'target',armor:4},{kind:'draw',count:1})}),
 // Селестия: копирует чужие карты, не меняя коллекцию.
 celestia.spell('stolen-scroll','Чужой свиток',1,{mana:1,text:'Копирует случайную карту из руки врага в вашу руку.',effect:{kind:'copyCard',from:'enemyHand'}}),
 celestia.spell('mirror-gate','Зеркальные врата',2,{mana:2,aim:'enemyUnit',text:'Возвращает вражеское существо в руку владельца.',effect:{kind:'bounce'}}),
 celestia.unit('deep-illusionist','Иллюзионистка глубин',3,{mana:3,attack:2,health:4,text:'При выходе копирует случайную карту из руки врага.',abilities:[{on:'deploy',effect:{kind:'copyCard',from:'enemyHand'}}]}),
 celestia.spell('reflected-strike','Отражённый удар',4,{mana:4,aim:'enemyUnit',text:'Копирует выбранного врага вам в руку. Наносит ему 3 урона.',effect:sequence({kind:'copyCard',from:'target'},{kind:'damage',amount:3})}),
 // Флора: развитие маны и создание собственного поля.
 flora.spell('life-seed','Семя жизни',1,{mana:1,text:'Призывает росток 1/2.',effect:{kind:'summon',card:'spring-sprout',count:1}}),
 flora.spell('wild-growth','Дикий рост',2,{mana:2,text:'Увеличивает максимум маны на 1 (до 10).',effect:{kind:'increaseMana',amount:1}}),
 flora.unit('grove-keeper','Хранительница рощи',3,{mana:3,attack:2,health:4,aim:'allyUnit',text:'При выходе даёт союзному существу +1/+2.',abilities:[{on:'deploy',effect:{kind:'buffStats',scope:'target',attack:1,health:2}}]}),
 flora.spell('blooming','Цветение',4,{mana:4,text:'Даёт всем союзным существам +1/+1. Лечит вашего героя на 3.',effect:sequence({kind:'buffStats',scope:'allAllies',attack:1,health:1},{kind:'heal',hero:true,amount:3})}),
 // Роксана: прямой урон и огненные заклинания.
 roxana.spell('fire-spark','Искра пламени',1,{mana:1,aim:'enemyUnit',text:'Наносит 2 урона существу.',effect:{kind:'damage',amount:2}}),
 roxana.spell('flame-arrow','Огненная стрела',2,{mana:2,aim:'enemyCharacter',text:'Наносит 3 урона врагу.',effect:{kind:'damage',amount:3}}),
 roxana.unit('flame-elemental','Элементаль пламени',3,{mana:3,attack:3,health:3,text:'После вашего огненного заклинания получает +1 к атаке.',abilities:[{on:'spellPlayed',school:'fire',effect:{kind:'buffAttack',amount:1}}]}),
 roxana.spell('fire-wave','Волна пламени',4,{mana:4,aim:'enemyRow',text:'Наносит 3 урона всем врагам в выбранном ряду.',effect:{kind:'damageGroup',scope:'row',amount:3}}),
 // Оникс: полезные предсмертные эффекты и воскрешение.
 onyx.spell('black-feather','Чёрное перо',1,{mana:1,text:'Берёт карту и лечит вашего героя на 1.',effect:sequence({kind:'draw',count:1},{kind:'heal',hero:true,amount:1})}),
 onyx.unit('shadow-raven','Теневой ворон',2,{mana:2,attack:2,health:2,text:'При гибели берёт карту.',abilities:[{on:'death',effect:{kind:'draw',count:1}}]}),
 onyx.unit('grave-keeper','Жрица сумерек',3,{mana:3,attack:3,health:3,text:'При гибели призывает воронёнка 1/1.',abilities:[{on:'death',effect:{kind:'summon',card:'ravenling',count:1}}]}),
 onyx.spell('dark-revival','Призыв из тьмы',4,{mana:4,text:'Воскрешает случайного союзника за 4 маны или дешевле, без эффекта выхода.',effect:{kind:'revive',maxMana:4}}),
 // Соль: широкая заморозка и разрушение ледяного поля.
 sol.spell('salt-frost','Ледяная соль',1,{mana:1,aim:'enemyUnit',text:'Наносит 1 урон вражескому существу и замораживает его.',effect:sequence({kind:'damage',amount:1},{kind:'freeze'})}),
 sol.spell('polar-current','Полярное течение',2,{mana:2,aim:'enemyRow',text:'Замораживает всех врагов в выбранном ряду.',effect:{kind:'rowFreeze',amount:0}}),
 sol.unit('frozen-reef','Стражница ледяного рифа',3,{mana:4,attack:2,health:4,taunt:true,aim:'enemyUnit',text:'Провокация. При выходе замораживает выбранного врага.',abilities:[{on:'deploy',effect:{kind:'freeze'}}]}),
 sol.spell('deep-shatter','Разлом глубин',4,{mana:4,text:'Наносит 1 урон всем вражеским существам, замороженным — 4.',effect:{kind:'damageGroup',scope:'enemyUnits',amount:1,frozenAmount:4}}),
 // Тесса: ломает броню, не превращая её в прямой урон.
 tessa.spell('cinder-shard','Осколок жара',1,{mana:1,aim:'enemyUnit',text:'Разрушает всю броню вражеского существа и наносит ему 1 урон.',effect:sequence({kind:'stripArmor',scope:'target'},{kind:'damage',amount:1})}),
 tessa.weapon('magma-hammer','Магмовый молот',2,{mana:3,attack:3,durability:2,text:'Оружие. Герой может атаковать, теряя 1 прочность за удар.'}),
 tessa.unit('obsidian-sentinel','Обсидиановый страж',3,{mana:3,attack:3,health:4,text:'После нанесения урона в бою разрушает оставшуюся броню цели.',abilities:[{on:'damageDealt',effect:{kind:'stripArmor',scope:'target'}}]}),
 tessa.spell('molten-fault','Лавовый разлом',4,{mana:4,aim:'enemyRow',text:'Разрушает броню всех врагов в выбранном ряду и наносит им 3 урона.',effect:sequence({kind:'stripArmor',scope:'row'},{kind:'damageGroup',scope:'row',amount:3})}),
 // Фиби: копии имеют собственное происхождение; чужая коллекция не меняется.
 fibi.spell('pilfer-dust','Пыльца воровки',1,{mana:1,text:'Копирует случайную карту из колоды врага в вашу руку.',effect:{kind:'copyCard',from:'enemyDeck'}}),
 fibi.unit('fairy-thief','Карманница',2,{mana:2,attack:2,health:2,text:'При гибели копирует случайную карту из руки врага.',abilities:[{on:'death',effect:{kind:'copyCard',from:'enemyHand'}}]}),
 fibi.unit('stolen-echo','Эхо трофея',3,{mana:3,attack:2,health:3,text:'После розыгрыша вами скопированной карты получает +1/+1.',abilities:[{on:'copiedPlayed',effect:{kind:'buffStats',scope:'source',attack:1,health:1}}]}),
 fibi.spell('mirror-pocket','Тайный тайник',4,{mana:4,text:'Копирует до двух карт из руки врага. Лечит вашего героя на 3.',effect:sequence({kind:'copyCard',from:'enemyHand',count:2},{kind:'heal',hero:true,amount:3})}),
 // Вейра: отступники ордена и эхо погибших. Считает только реальные смерти.
 veyra.unit('oathbound','Отступник',1,{mana:1,attack:1,health:2,tribe:'cultist',text:'Культист. При гибели лечит вашего героя на 2.',abilities:[{on:'death',effect:{kind:'heal',hero:true,amount:2}}]}),
 veyra.spell('echo-rite','Обряд эха',2,{mana:2,text:'Призывает двух культистов 1/1.',effect:{kind:'summon',card:'cultist-echo',count:2}}),
 veyra.unit('echo-warden','Хранительница эха',3,{mana:3,attack:2,health:4,tribe:'cultist',taunt:true,text:'Культист. Провокация. При гибели призывает культиста 1/1.',abilities:[{on:'death',effect:{kind:'summon',card:'cultist-echo',count:1}}]}),
 veyra.spell('forsaken-chorus','Хор отступников',4,{mana:3,text:'Наносит 1 урон всем существам врага. +1 за каждых двух погибших союзных культистов (до 4).',effect:{kind:'cultistDamage',scope:'enemyUnits',base:1,step:2,cap:4}}),
 // Мокка: секреты ставятся без цели, раскрываются лишь при нужном действии врага.
 mokka.secret('snare-thread','Скрытая петля',1,{mana:2,trigger:'heroAttackedByUnit',text:'Секрет: когда существо атакует вашего героя, наносит ему 3 урона до удара.',effect:{kind:'damage',amount:3}}),
 mokka.secret('thorn-ambush','Терновая засада',2,{mana:2,trigger:'enemyUnitPlayed',text:'Секрет: после выхода существа врага наносит ему 3 урона.',effect:{kind:'damage',amount:3}}),
 mokka.unit('mokka-scout','Дозорная чащи',3,{mana:3,attack:3,health:3,text:'При выходе устанавливает секрет «Скрытая петля», если это возможно.',abilities:[{on:'deploy',effect:{kind:'armSecrets',cards:['snare-thread'],count:1}}]}),
 mokka.secret('false-trail','Ложный след',4,{mana:3,trigger:'enemySpellPlayed',requiresSpace:true,text:'Секрет: после заклинания врага, если есть место, призывает двух приманок 1/2 с провокацией.',effect:{kind:'summon',card:'forest-decoy',count:2}}),
 // Тайра: каждый бонус проверяет исходный состав, а не остаток колоды.
 taira.spell('golden-tonic','Золотой настой',1,{mana:1,text:'Лечит героя на 2. Если исходная колода без повторов — берёт карту.',effect:sequence({kind:'heal',hero:true,amount:2},unique({kind:'draw',count:1}))}),
 taira.unit('vital-guard','Заступница очага',2,{mana:2,attack:2,health:3,taunt:true,text:'Провокация. Если исходная колода без повторов, при выходе получает 2 брони.',abilities:[{on:'deploy',effect:unique({kind:'buffStats',scope:'source',armor:2})}]}),
 taira.spell('hearth-blessing','Благословение очага',3,{mana:3,aim:'allyUnit',text:'Даёт союзному существу +1/+2. Если исходная колода без повторов — ещё +1/+1.',effect:sequence({kind:'buffStats',scope:'target',attack:1,health:2},unique({kind:'buffStats',scope:'target',attack:1,health:1}))}),
 taira.spell('sanctuary','Янтарный оберег',4,{mana:4,text:'Даёт герою 4 брони. Если исходная колода без повторов — берёт 2 карты.',effect:sequence({kind:'buffStats',scope:'hero',armor:4},unique({kind:'draw',count:2}))})
]
