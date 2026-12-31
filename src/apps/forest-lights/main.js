import {simulate,near,living,advanceLight} from '../../modules/forest-lights/index'
const hosted=import.meta.env.MODE==='forest-game'
const prefix=hosted?'idle2.forest-lights.play.':'idle2.forest-lights.demo.'
const saves={
 getItem:key=>localStorage.getItem(prefix+key),
 setItem:(key,value)=>localStorage.setItem(prefix+key,value)
}
const keeps={foe:new Image(),watch:new Image()}
keeps.foe.src=new URL('../../../art/forest-lights/copper.webp',import.meta.url).href
keeps.watch.src=new URL('../../../art/forest-lights/river.webp',import.meta.url).href
function fortPortrait(k){
 const icon=keeps[k].cloneNode()
 icon.alt='';icon.className='fortPortrait'
 return icon
}
const captains=new Image()
captains.src=new URL('../../../art/forest-lights/captains.webp',import.meta.url).href
const wildArt=new Image(),beastArt=new Image()
wildArt.src=new URL('../../../art/forest-lights/wild.webp',import.meta.url).href
beastArt.src=new URL('../../../art/forest-lights/beasts.webp',import.meta.url).href
const treasureArt=new Image()
treasureArt.src=new URL('../../../art/forest-lights/treasure.webp',import.meta.url).href
const badgesArt=new Image();badgesArt.src=new URL('../../../art/forest-lights/badges.webp',import.meta.url).href
const faces=new Image();faces.src=new URL('../../../art/forest-lights/faces.webp',import.meta.url).href
document.getElementById('leaveForest').hidden=!hosted
const el=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),atlas=new Image(),extra=new Image()
atlas.src=new URL('../../../art/forest-lights/atlas.webp',import.meta.url).href
extra.src=new URL('../../../art/forest-lights/extra.webp',import.meta.url).href
const arrivals=new Image();arrivals.src=new URL('../../../art/forest-lights/arrivals.webp',import.meta.url).href
const scene=new Image(),legends=new Image()
scene.src=new URL('../../../art/forest-lights/town.webp',import.meta.url).href
legends.src=new URL('../../../art/forest-lights/legends.webp',import.meta.url).href

// The expedition owns its town. Positions 0–6 are deployed, 7–10 are reserve.
const tiers=[[0,1,2,4,14,15],[3,5,6,16,17],[10,11,12,13,18,19]]
const stages=['Лесной лагерь','Застава','Лесная крепость']
const buildCost=[null,[90,3],[180,6]]
const hireCost=k=>[7,8].includes(k)?60:[45,60,75][tiers.findIndex(t=>t.includes(k))]
const levelIncome=[0,15,30],rerollCost=15
const serialCode=100
const kindOf=code=>code%serialCode
const elite=code=>code>=serialCode
const isSoldier=code=>Number.isInteger(code)&&code>=0&&code<2*serialCode&&([7,8].includes(kindOf(code))||tiers.some(t=>t.includes(kindOf(code))))
const nullableSlot=c=>c===null||isSoldier(c)
const isLine=l=>Array.isArray(l)&&l.length===7&&l.every(nullableSlot)&&l.some(isSoldier)
const sameLine=(a,b)=>isLine(b)&&a.slice().sort().join('|')===b.slice().sort().join('|')
const slotsOf=s=>[...s.line,...s.bench]
const revSlots=(s,v)=>({...s,line:v.slice(0,7),bench:v.slice(7)})
const normalCopies=(s,kind)=>slotsOf(s).filter(x=>x===kind).length
const shopSeed=()=>({level:1,branch:null,serviceDay:0,line:[0,1,null,2,null,null,4],bench:Array(4).fill(null),shop:[2,0,2],rollId:0,locked:false})
const branches=[
 {name:'Звериный двор',units:[5,13],focus:'Волк усиливает соседей, олень поддерживает тыл.'},
 {name:'Лунная обсерватория',units:[6,12],focus:'Дух бьёт по соседним целям, моль укрепляет свой ряд.'}
]
const districtCost=[60,2]
function districtBlock(s,k,train){
 const b=branches[s.branch]
 if(!b||!b.units.includes(k)||s.done)return 'Недоступно'
 if(s.level<2+b.units.indexOf(k))return 'Нужна крепость III'
 if(train&&s.level<3)return 'Нужна крепость III'
 if(s.serviceDay===s.day)return 'Доступно завтра'
 if(train&&!slotsOf(s).includes(k))return 'Нет обычного отряда'
 if(!train)return hireBlock({...s,shop:[k]},0)
 if(s.gold<2*hireCost(k))return 'Недостаточно золота'
 return ''
}
function districtAction(s,cmd){
 if(s.done)return s
 if(cmd.type==='district'){
  if(s.branch!==null||s.level<2||![0,1].includes(cmd.branch)||s.gold<districtCost[0]||s.wood<districtCost[1])return s
  return {...s,branch:cmd.branch,gold:s.gold-districtCost[0],wood:s.wood-districtCost[1]}
 }
 const {k,train}=cmd
 if(cmd.day!==s.day||typeof train!=='boolean'||districtBlock(s,k,train))return s
 if(train){
  const a=slotsOf(s)
  a[a.indexOf(k)]=k+serialCode
  return revSlots({...s,gold:s.gold-2*hireCost(k),serviceDay:s.day},a)
 }
 // Use the same placement and merging rules as the tavern, preserving its offers.
 const hired=townCommand({...s,shop:[k]},{type:'hire',rollId:s.rollId,slot:0})
 return {...hired,shop:s.shop,locked:s.locked,serviceDay:s.day}
}

// A species counts once, including when deployed in both normal and golden form.
const bonds=[
 {name:'Роща',kinds:[0,4,7,10,13,14,16],color:'#a8e6a1',effect:'Здоровье бойцов Рощи',short:'Здоровье',factor:2},
 {name:'Стая',kinds:[1,3,5,15,18],color:'#ffb777',effect:'Атака всего переднего ряда',short:'Атака фронта',factor:1},
 {name:'Поток',kinds:[2,6,8,11,12,17,19],color:'#88d9ff',effect:'Атака всего тыла',short:'Атака тыла',factor:1}
]
const bondOf=k=>bonds.find(g=>g.kinds.includes(kindOf(k)))
function bondState(line){
 const active=new Set(line.filter(isSoldier).map(kindOf))
 return bonds.map(g=>{
  const count=g.kinds.filter(k=>active.has(k)).length
  return {...g,count,bonus:g.factor*Math.max(0,Math.min(2,count-1))}
 })
}
function applyBonds(allies,line,drill){
 const [grove,pack,flow]=bondState(line)
 for(const u of allies){
  const hp=(grove.kinds.includes(u.kind)?grove.bonus:0)+(drill?.[u.front?0:1]||0)
  u.hp+=hp;u.max+=hp
  u.atk+=u.front?pack.bonus:flow.bonus
 }
}
function recruitEffect(s,k){
 if(k===0)return {...s,wood:s.wood+1}
 if(k===1)return {...s,left:Math.min(12,s.left+2)}
 if(k===2)return {...s,gold:s.gold+10}
 if(k===5||k===6){
  const drill=s.drill.slice(),i=k===5?0:1
  drill[i]=Math.min(3,drill[i]+1)
  return {...s,drill}
 }
 return s
}
function perk(s,k){
 if(k===0)return '+1 древесины'
 if(k===1)return s.left===12?'Шаги уже на максимуме':'+'+Math.min(2,12-s.left)+' к запасу хода'
 if(k===2)return 'Возврат 10 золота'
 if(k===5||k===6){
  const row=k===5?'Передний ряд':'Тыл'
  return row+(s.drill[k===5?0:1]>=3?' уже получил +3 здоровья':' получит +1 здоровья до конца похода')
 }
 return ''
}
const hallCost={gold:60,wood:2}
const halls={
 foe:['Монетный двор','Казармы Роя','Храм янтаря'],
 watch:['Торговый дом','Дозорная башня','Источник прилива']
}
const hallTypes=['Экономика','Армия','Магия']
const hallEffects=k=>['+30 золота каждое утро',k==='foe'?'+3 здоровья каждому бойцу переднего ряда':'+3 здоровья каждому бойцу в тылу','+1 к силе выбранного заклинания']
const yieldOf=r=>r.lost?(r.hall===0?60:30):0
const rent=s=>yieldOf(s.foe)+yieldOf(s.watch)
const arcana=s=>Number(s.foe.hall===2)+Number(s.watch.hall===2)
const campaignDrill=s=>[s.drill[0]+(s.foe.hall===1?3:0),s.drill[1]+(s.watch.hall===1?3:0)]
function raiseHall(s,{side,choice,day}){
 if(s.done||day!==s.day||!sides.includes(side)||localAt(s)!==side||![0,1,2].includes(choice))return s
 const r=s[side]
 if(r.hall!==undefined||s.gold<hallCost.gold||s.wood<hallCost.wood)return s
 return {...s,gold:s.gold-hallCost.gold,wood:s.wood-hallCost.wood,
  [side]:{...r,hall:choice,report:halls[side][choice]+' · '+hallEffects(side)[choice]}}
}
function spellText(kit,power){
 const value=skillRank(kit,8)+power+(kit.item===11?2:0)
 return ['Передний ряд получает +'+(3+value)+' здоровья на бой.','Бойцы в тылу получают +'+(1+value)+' к атаке на бой.','Атака вражеского Лучевого дозора снижается на '+(1+value)+' до конца боя.'][kit.spell-3]
}

const settlements={
 foe:{building:'Литейная Роя',units:[7,8]},
 watch:{building:'Речная пристань',units:[5,6]}
}
const localAt=(s,i=s.pos)=>sides.find(k=>s[k].lost&&base(k)===i)
const worksCost=[60,2]
function localBlock(s,k,unit){
 if(s.done||!sides.includes(k)||localAt(s)!==k)return 'Посетите свою крепость'
 const r=s[k],place=settlements[k]
 if(unit===null){
  if(r.works)return 'Уже построено'
  if(s.gold<worksCost[0]||s.wood<worksCost[1])return 'Не хватает ресурсов'
  return ''
 }
 if(!place.units.includes(unit))return 'Недоступно'
 if(!r.works&&unit===place.units[1])return 'Нужна постройка'
 if(r.hiredDay===s.day)return 'Завтра'
 return hireBlock({...s,shop:[unit]},0)
}
function localAction(s,{side,day,unit}){
 if(day!==s.day||localBlock(s,side,unit))return s
 const city=s[side]
 if(unit===null)return {...s,gold:s.gold-worksCost[0],wood:s.wood-worksCost[1],[side]:{...city,works:true}}
 const next=townCommand({...s,shop:[unit]},{type:'hire',slot:0,rollId:s.rollId})
 return {...next,shop:s.shop,locked:s.locked,[side]:{...city,hiredDay:s.day}}
}
function validLocal(s,k){
 const r=s[k]
 return (r.hall===undefined||r.lost&&[0,1,2].includes(r.hall))&&
  (r.works===undefined||r.works===true&&r.lost)&&
  (r.hiredDay===undefined||r.lost&&Number.isSafeInteger(r.hiredDay)&&r.hiredDay>=1&&r.hiredDay<=s.day)
}

function validTown(s){
 if(!Array.isArray(s.drill)||s.drill.length!==2||!s.drill.every(v=>Number.isInteger(v)&&v>=0&&v<=3))return false
 if(![null,0,1].includes(s.branch)||s.branch!==null&&s.level<2||!Number.isSafeInteger(s.serviceDay)||s.serviceDay<0||s.serviceDay>s.day||s.branch===null&&s.serviceDay!==0)return false
 if(!Number.isInteger(s.level)||s.level<1||s.level>3||!Array.isArray(s.bench)||s.bench.length!==4||!s.bench.every(nullableSlot))return false
 const available=tiers.slice(0,s.level).flat()
 const allowedKinds=[...available]
 for(const k of sides){
  if(!validLocal(s,k))return false
  if(s[k].lost)allowedKinds.push(...settlements[k].units.slice(0,s[k].works?2:1))
 }
 return typeof s.locked==='boolean'&&Number.isSafeInteger(s.rollId)&&s.rollId>=0&&
  Array.isArray(s.shop)&&s.shop.length===3&&s.shop.every(c=>c===null||available.includes(c))&&
  slotsOf(s).every(c=>c===null||allowedKinds.includes(kindOf(c)))&&allowedKinds.every(k=>normalCopies(s,k)<3)
}
function deal(s,upgrade=false){
 const rollId=s.rollId+1
 // Seeded offers. The first card always comes from the highest tier.
 let seed=(Math.imul(rollId,2654435761)^Math.imul(s.level,2246822519))>>>0
 const take=pool=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return pool[Math.floor(seed/4294967296*pool.length)]}
 const high=tiers[s.level-1],pool=tiers.slice(0,s.level).flat()
 const first=take(high),second=take((upgrade?high:pool).filter(k=>k!==first))
 const pairs=pool.filter(k=>normalCopies(s,k)===2)
 const last=take((pairs.length&&!upgrade?pairs:pool.filter(k=>k!==second&&k!==first)))
 return {...s,rollId,locked:false,shop:[first,second,last]}
}
function hireBlock(s,i){
 const k=s.shop[i]
 if(!Number.isInteger(i)||k==null||s.done)return 'Недоступно'
 if(s.gold<hireCost(k))return 'Нужно ещё '+(hireCost(k)-s.gold)+' золота.'
 if(normalCopies(s,k)<2&&!slotsOf(s).includes(null))return 'Мест нет. Освободите ячейку в армии или соберите тройку.'
 return ''
}
const sellValue=code=>Math.floor(hireCost(kindOf(code))/3)*(elite(code)?3:1)
function townCommand(s,cmd){
 if(s.done)return s
 const i=cmd.slot
 switch(cmd.type){
  case 'hall':return raiseHall(s,cmd)
  case 'local':return localAction(s,cmd)
  case 'service':case 'district':return districtAction(s,cmd)
  case 'hire':{
   if(cmd.rollId!==s.rollId||hireBlock(s,i))return s
   const k=s.shop[i],army=slotsOf(s),shop=s.shop.slice()
   if(normalCopies(s,k)===2){
    const a=army.indexOf(k),b=army.lastIndexOf(k)
    army[a]=k+serialCode;army[b]=null
   }else {
    const order=[2,4,6,8,11,12,14,15,17,19].includes(k)?[3,4,5,6,0,1,2,7,8,9,10]:[0,1,2,3,4,5,6,7,8,9,10]
    army[order.find(p=>army[p]===null)]=k
   }
   shop[i]=null
   return recruitEffect(revSlots({...s,shop,gold:s.gold-hireCost(k),locked:s.locked&&shop.some(Number.isInteger)},army),k)
  }
  case 'sell':{
   const a=slotsOf(s)
   if(!Number.isInteger(i)||a[i]==null||a[i]!==cmd.unit)return s
   const price=sellValue(a[i]);a[i]=null
   return a.slice(0,7).some(isSoldier)?revSlots({...s,gold:s.gold+price},a):s
  }
  case 'swap':{
   const a=slotsOf(s),j=cmd.to
   if(![i,j].every(x=>Number.isInteger(x)&&x>=0&&x<a.length)||i===j||a[i]===a[j])return s
   ;[a[i],a[j]]=[a[j],a[i]]
   return a.slice(0,7).some(isSoldier)?revSlots(s,a):s
  }
  case 'upgrade':{
   const cost=buildCost[s.level]
   if(cmd.level!==s.level||!cost||cost[0]>s.gold||cost[1]>s.wood)return s
   return deal({...s,level:s.level+1,gold:s.gold-cost[0],wood:s.wood-cost[1]},true)
  }
  case 'reroll':return cmd.rollId===s.rollId&&s.gold>=rerollCost?deal({...s,gold:s.gold-rerollCost}):s
  case 'lock':return s.shop.some(Number.isInteger)?{...s,locked:!s.locked}:s
  default:return s
 }
}

// Isolated, deterministic encounter. UI only replays returned frames.
const roster=[
 ['Древень',2,12,'Впереди принимает удары на себя и снижает каждый на 1. При гибели даёт выжившим +2 здоровья.'],
 ['Огненная рысь',5,5,'Атакует дважды, если переживает первый удар.'],
 ['Нага-охотница',4,4,'Стреляет без ответного урона. В тылу получает +2 к атаке.'],
 ['Снежный грифон',4,8,'Бьёт по ближайшему врагу в тылу, пока там есть цели.'],
 ['Фея орхидей',2,5,'Стреляет. После выстрела лечит самого раненого союзника на 3.'],
 ['Ледяной волк',4,7,'В начале боя даёт по +2 к атаке соседям в своём ряду.'],
 ['Дух реки',3,5,'Стреляет. Волна наносит ещё 2 урона соседям цели в её ряду.'],
 ['Жук-часовой',3,9,'Бьёт ближайшего противника в первом ряду.'],
 ['Лучевой дозор',4,6,'Стреляет без ответного урона.'],
 ['Страж шлюза',6,22,'Удар по цели и ещё 2 урона её соседям в этом ряду.'],
 ['Бронешип',3,13,'При ответном ударе наносит на 3 урона больше.'],
 ['Феникс',6,7,'Стреляет. Пламя наносит 2 урона остальным врагам в первом ряду. При гибели наносит 3 урона всем врагам.'],
 ['Лунная моль',3,7,'Стреляет. В начале боя даёт соседям по ряду +4 здоровья.'],
 ['Коронованный олень',5,11,'В первом ряду даёт всем бойцам в тылу +2 к атаке.'],
 ['Златокрылка',2,5,'Стреляет. После выстрела лечит соседа слева в своём ряду на 4.'],
 ['Пепельный ворон',2,5,'Стреляет. При гибели союзника наносит 2 урона врагу с наименьшим здоровьем.'],
 ['Мохолап',3,12,'Первые два раза, когда его лечат в бою, получает +2 к атаке.'],
 ['Лазурная цапля',3,6,'Стреляет и метит выжившую цель. Следующий союзник бьёт её на 3 сильнее и снимает метку.'],
 ['Саблезуб',6,10,'Если первый удар убивает цель, сразу атакует ещё раз. Должен пережить ответ.'],
 ['Зеркало истока',3,8,'Стреляет. Раз за бой повторяет эффект гибели соседнего Древня или Феникса в своём ряду.']
]
roster.push(['Ледяной медведь',5,13,'Ледяной панцирь снижает урон каждого попадания на 1.'],['Янтарный скорпион',4,8,'Жало наносит ещё 4 урона при ответном ударе.'])
function stats(code){
 const k=kindOf(code),[title,base,hp,skill]=roster[k],star=elite(code)
 return {kind:k,name:title+(star?' ★':''),base:base*(star?2:1),max:hp*(star?2:1),skill,star}
}
function formation(line,kit,enemy,drill,power=0,leader=null){
 if(!isLine(line))throw Error('Неверный состав')
 const units=(ids,side)=>ids.map((code,slot)=>{
  const front=slot<3,id=side*7+slot
  if(code===null)return {id,slot,side,empty:true,front,hp:0,name:'Свободное место'}
  const {kind,name,base,max,skill,star}=stats(code)
  return {id,slot,side,kind,name,skill,hp:max,max,atk:base,front,star,col:front?slot*2-2:(slot-3)*2-(side?1:3),ranged:[2,4,6,8,11,12,14,15,17,19].includes(kind)}
 })
 const b=[...units(line,0),...units(enemy||[7,9,7,8,8],1)]
 const allies=living(b,0)
 for(const u of allies){
  for(const friend of allies){
   if(friend.kind===5&&near(friend,u))u.atk+=2
   if(friend.kind===12&&near(friend,u)){u.hp+=4;u.max+=4}
   if(friend.kind===13&&friend.front&&!u.front)u.atk+=2
  }
  if(u.kind===2&&!u.front)u.atk+=2
 }
 applyBonds(allies,line,drill)
 leadPatrol(b,leader)
 empower(b,kit,power)
 return b
}
function resolve(line,kit,enemy,drill,power=0,leader=null){
 return simulate(formation(line,kit,enemy,drill,power,leader))
}

const finds=s=>[s.orb,s.mine,s.mill,s.loot].filter(Boolean).length
const milestones=[0,40,80,160],numerals=['I','II','III','IV']
const skillRank=(kit,k)=>kit.skills.filter(i=>i===k).length
function totalXp(s){
 const exploration=finds(s)*20
 const field=(s.taken||[]).filter(i=>sites.get(i)?.army).length*20
 const battles=field+(s.patrolWins||0)*30+(s.defeated?40:0)+60*Number(!!s.foe?.lost)+60*Number(!!s.watch?.lost)
 return exploration+battles
}
const experience=s=>Math.min(milestones.at(-1),totalXp(s))
const rank=s=>milestones.filter(v=>experience(s)>=v).length
const unspent=s=>rank(s)-1-s.kit.skills.length

const vaults=[
 {name:'Львиный склеп',type:'vault',army:[7,7,8],relic:9,supply:[90,3],anchor:[14,24]},
 {name:'Лесной тайник',type:'vault',army:[5,3,5,6],relic:10,supply:[130,4],anchor:[28,24]},
 {name:'Зал короны',type:'vault',army:[107,7,7,8,8],relic:11,supply:[190,6],anchor:[16,33]}
]
const quality=['Обычный','Редкий','Редкий',,,,,,,'Редкий','Эпический','Легендарный']
function addVaults(initial){
 const blocked=[...names.keys(),...sites.keys(),start,gate,citadel,keep2]
 for(const vault of vaults){
  const [x,y]=vault.anchor
  const candidates=tiles.map((_,i)=>i).filter(i=>tiles[i]===-1&&Y(i)>10&&!blocked.includes(i))
  const cost=i=>Math.hypot(X(i)-x,Y(i)-y)+Math.max(0,2.35-Math.min(...blocked.map(j=>Math.hypot(X(i)-X(j),Y(i)-Y(j)))))*6
  const sorted=candidates.map(i=>[i,cost(i)]).sort((a,b)=>a[1]-b[1])
  const spot=sorted.find(([i])=>route(initial,i).length)
  if(!spot)throw Error('Нет пути к сокровищнице')
  sites.set(spot[0],vault);blocked.push(spot[0])
 }
}
function validTreasure(s){
 const owned=s.relics??[]
 if(!Array.isArray(owned)||new Set(owned).size!==owned.length)return false
 if(!owned.every(id=>id>=9&&id<=11&&Number.isInteger(id)&&s.taken?.some(i=>sites.get(i)?.relic===id)))return false
 if(s.reward==null)return true
 const vault=sites.get(s.reward)
 return !s.done&&s.pos===s.reward&&vault?.type==='vault'&&s.taken?.includes(s.reward)&&!owned.includes(vault.relic)
}
function claimTreasure(s,cmd){
 if(cmd.type!=='claimVault'||cmd.pos!==s.reward)return s
 const {relic,supply}=sites.get(s.reward)
 if(cmd.pick==='supplies')return {...s,reward:null,gold:s.gold+supply[0],wood:s.wood+supply[1]}
 if(cmd.pick!=='relic')return s
 return {...s,reward:null,relics:[...(s.relics||[]),relic],kit:{...s.kit,item:relic}}
}

const gifts=[
 ['Алый шарф','Первый живой боец каждого ряда получает +1 к атаке.','Есть с начала похода'],
 ['Медный шар','Страж шлюза теряет 5 здоровья до первого удара.','Гнездо Скакуна'],
 ['Речной кулон','Все ваши стрелки получают +2 здоровья.','Найдите сундук'],
 ['Живая изгородь','Передний ряд получает +3 здоровья на бой.','Есть с начала похода'],
 ['Солнечная стрела','Бойцы в тылу получают +1 к атаке на бой.','Есть с начала похода'],
 ['Ледяной затвор','Оба лучевых дозора теряют по 1 атаке на бой.','Уровень II'],
 ['Натиск','Передний ряд получает +1 к атаке.'],
 ['Стойкость','Все союзники получают +1 здоровья.'],
 ['Чародейство','Усиливает выбранное заклинание ещё на 1.'],
 ['Щит льва','Бойцы переднего ряда получают +4 здоровья.','Львиный склеп'],
 ['Лук рощи','Все стрелки получают +2 к атаке.','Лесной тайник'],
 ['Венец долины','Все союзники получают +1 здоровья, заклинание усиливается на 2.','Зал короны']
]
const known=(s,k)=>k>=9?!!s.relics?.includes(k):[true,s.orb,s.loot,true,true,rank(s)>=2,true,true,true][k]
function allowed(s,c){
 return !!c&&[0,1,2,9,10,11].includes(c.item)&&[3,4,5].includes(c.spell)&&known(s,c.item)&&known(s,c.spell)&&Array.isArray(c.skills)&&c.skills.length<rank(s)&&c.skills.every(k=>[6,7,8].includes(k))
}
function empower(b,c,power=0){
 if(!c)return
 const magic=power+skillRank(c,8)+(c.item===11?2:0),team=living(b,0)
 for(const u of team){
  const hp=skillRank(c,7)+(c.item===9&&u.front?4:0)+(c.item===11?1:0)+(c.item===2&&u.ranged?2:0)+(c.spell===3&&u.front?3+magic:0)
  u.hp+=hp;u.max+=hp
  if(c.item===10&&u.ranged)u.atk+=2
  if(c.item===0&&team.find(t=>t.front===u.front)===u)u.atk++
  if(u.front)u.atk+=skillRank(c,6)
  if(c.spell===4&&!u.front)u.atk+=1+magic
 }
 for(const u of living(b,1)){
  if(c.item===1&&u.kind===9)u.hp-=5
  if(c.spell===5&&u.kind===8)u.atk=Math.max(0,u.atk-1-magic)
 }
}

// Pure rules. Coordinates, commands and balances are local to this adventure.
const N=40,key=(x,y)=>y*N+x, X=i=>i%N,Y=i=>Math.floor(i/N),guard=key(18,13),gate=key(19,11),start=key(15,17)
let home,nest,chest,mine,mill,names,roads,tiles,sites,citadel,outposts,mapNumber,keep2
const river=[[9,-1],[11,5],[14,8],[19,10],[23,13],[31,15],[33,17],[37,15],[41,14]]
const dist=(x,y,line)=>Math.min(...line.slice(1).map(([b,d],i)=>{let [a,c]=line[i],u=b-a,v=d-c,t=Math.max(0,Math.min(1,((x-a)*u+(y-c)*v)/(u*u+v*v)));return Math.hypot(x-a-u*t,y-c-v*t)}))
const roll=(x,y,s=0)=>{let z=Math.sin(x*193.3+y*31.7+s*97.2)*28791;return z-Math.floor(z)}
const pools=[[8.92,17.51,1.98,1.27],[10.22,17.96,1.13,.79],[8.05,16.71,1.14,.84],[16.08,20.04,1.13,.71],[15.6,20.4,.63,.66]]
const brook=[[9.9,17.85],[11.15,18.42],[11.74,19.13],[12.48,19.69],[13,20],[13.63,19.85],[14.37,19.54],[15.7,20.17]]
function bank(x,y){
 let edge=dist(x,y,brook)-.21
 for(const [a,b,w,h] of pools)edge=Math.min(edge,(Math.hypot((x-a)/w,(y-b)/h)-1)*h)
 return edge
}
function ridge(x,y){
 return (x>=9&&x<=15&&y<=10&&y>=8)||(x>=20&&x<=23&&y>=13&&y<=16)||(x<=9&&y>=20&&y<=23)
}
const buildTiles=next=>Array.from({length:N*N},(_,i)=>{
 const x=X(i),y=Y(i),rd=Math.min(...roads.map(a=>dist(x,y,a))),water=dist(x,y,river)<1.05
 if(water||i===gate||bank(x,y)<0&&rd>.52)return -2
 if(rd<1.2||names.has(i))return -1
 const f=next()
 return f<.14?-1:f<.52?0:f<.89?1:2
})
const inSight=(s,i)=>Math.hypot(X(i)-X(s.pos),Y(i)-Y(s.pos))<=7
function route(s,t,explore=false){
 if(explore&&!s.seen[t]){
  const distTo=i=>Math.hypot(X(i)-X(t),Y(i)-Y(t))
  const edges=tiles.map((_,i)=>i).filter(i=>s.seen[i]&&tiles[i]===-1&&i!==s.pos&&[i-1,i+1,i-N,i+N].some(j=>j>=0&&j<tiles.length&&!s.seen[j]))
  edges.sort((a,b)=>distTo(a)-distTo(b))
  for(const i of edges){const p=route(s,i);if(p.length)return p}
  return []
 }
 if(tiles[t]!==-1||!s.seen[t]||s.pos===t)return []
 const parent=new Map([[s.pos,-1]]),q=[s.pos]
 const open=i=>tiles[i]===-1&&s.seen[i]
 for(const i of q){
  if(i===t){const path=[];for(let v=t;v!==s.pos;v=parent.get(v))path.unshift(v);return path}
  if(i!==s.pos&&(s.foe&&enemyAt(s,i)&&(inSight(s,i)||siegeAt(s,i))||i===guard||i===nest&&!s.orb||i===chest&&!s.loot||i===mill&&(!s.mill||s.foe&&captured(s,mill))||i===mine&&(!s.mine||s.foe&&captured(s,mine))))continue
  for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1],[1,-1],[-1,-1],[1,1],[-1,1]]){
   let x=X(i)+a,y=Y(i)+b,j=key(x,y)
   if(x<0||x>=N||y<0||y>=N||parent.has(j)||!open(j))continue
   if(a&&b&&(!open(i+a)||!open(i+b*N)))continue
   parent.set(j,i);q.push(j)
  }
 }
 return []
}
function reveal(pos,old){return tiles.map((_,i)=>old[i]||Math.hypot(X(i)-X(pos),Y(i)-Y(pos))<=7)}
const cost={gold:180,wood:6},daily={gold:90,wood:3}
const ready=s=>s.gold>=cost.gold&&s.wood>=cost.wood
// Optional discoveries never block a road. Rewards are explicit map commands.
const catalog=[...new Map([
 [key(13,13),{name:'Россыпь монет',type:'gold',gold:30}],
 [key(17,16),{name:'Вязанка дров',type:'wood',wood:2}],
 [key(14,22),{name:'Забытый кошель',type:'gold',gold:45}],
 [key(21,18),{name:'Запас лесорубов',type:'wood',wood:2}],
 [key(10,12),{name:'Ключ под скалой',type:'spring',steps:4}],
 [key(18,20),{name:'Озёрный ключ',type:'spring',steps:4}],
 [key(14,18),{name:'Ледяная стая',type:'pack',army:[5,5],gold:60}],
 [key(16,13),{name:'Руины водовода',type:'ruin',army:[7,7,8],gold:75,wood:2}],
 [key(21,21),{name:'Старый караул',type:'ruin',army:[7,8,7,8],gold:90,wood:3}]
]).values()]
const discovery=(s,i=s.pos)=>s.done||s.taken?.includes(i)||inSight(s,i)&&enemyAt(s,i)?null:sites.get(i)
const prize=a=>a.type==='vault'?gifts[a.relic][0]+' или припасы':a.steps?'До +4 шагов':[['gold',' зол.'],['wood',' дер.']].filter(([k])=>a[k]).map(([k,u])=>'+'+a[k]+u).join(' ')
function collect(s,a){
 if(a.steps&&s.left>=12)return s
 return {...s,taken:[...(s.taken||[]),s.pos],gold:s.gold+(a.gold||0),wood:s.wood+(a.wood||0),left:Math.min(12,s.left+(a.steps||0))}
}
function siegeAt(s,i=s.pos){
 return sides.find(k=>base(k)===i&&!s[k].lost)
}
const needsCamp=s=>!s.done&&!!siegeAt(s)&&s.camp!==s.pos&&!s[siegeAt(s)].rest
function siegeStatus(s,k){
 if(s[k].lost)return '+'+yieldOf(s[k])+' зол.'
 if(s[k].rest)return 'Брешь · '+s[k].rest+' дн.'
 return s.camp===base(k)?'К штурму':'Осада'
}
const canFight=s=>!s.done&&!needsCamp(s)&&(!!discovery(s)?.army||clash(s)||s.pos===guard&&s.orb&&!s.defeated)
const canRepair=s=>s.pos===guard&&s.defeated&&s.orb&&ready(s)&&!s.done
const income=s=>({gold:(s.mine&&!captured(s,mine)?daily.gold:0)+levelIncome[s.level-1]+rent(s),wood:s.mill&&!captured(s,mill)?daily.wood:0})
function fresh(){return {version:12,patrolWins:0,camp:null,watch:newFoe("watch"),conquest:false,dispatch:"",drill:[0,0],mapNumber,taken:[],foe:newFoe(),kit:{item:0,spell:3,skills:[]},...shopSeed(),defeated:false,pos:start,day:1,left:12,orb:false,loot:false,done:false,mine:false,mill:false,gold:90,wood:3,seen:tiles.map((_,i)=>Math.hypot(X(i)-15,Y(i)-17)<9.2)}}
function apply(s,cmd){
 if(!s.done&&s.reward!=null)return claimTreasure(s,cmd)
 if(s.done)return s
 const site=discovery(s)
 if(cmd.type==='collect')return site&&!site.army?collect(s,site):s
 if(cmd.type==='fight'&&site?.army)return resolve(s.line,s.kit,site.army,campaignDrill(s),arcana(s)).won?(site.type==='vault'?{...collect(s,site),reward:s.pos}:collect(s,site)):s
 if(cmd.type==='kit')return allowed(s,cmd.kit)?{...s,kit:{...cmd.kit,skills:[...cmd.kit.skills]}}:s
 if(cmd.type==='formation'&&sameLine(s.line,cmd.line))return {...s,line:[...cmd.line]}
 if(cmd.type==='fight'&&clash(s))return !needsCamp(s)&&resolve(s.line,s.kit,defense(s),campaignDrill(s),arcana(s),patrolLeader(s)).won?beatRival(s):s
 if(cmd.type==='fight')return canFight(s)&&resolve(s.line,s.kit,null,campaignDrill(s),arcana(s)).won?{...s,defeated:true}:s
 if(cmd.type==='conquer')return castles(s)===2?{...s,done:true,conquest:true}:s
 if(cmd.type==='repair')return canRepair(s)?{...s,done:true,gold:s.gold-cost.gold,wood:s.wood-cost.wood}:s
 if(cmd.type==='end'){
  const inc=income(s)
  const day={...s,camp:siegeAt(s)?s.pos:null,day:s.day+1,left:12,gold:s.gold+inc.gold,wood:s.wood+inc.wood}
  return rivalDay(s.locked?{...day,locked:false}:deal(day))
 }
 if(cmd.type!=='step')return townCommand(s,cmd)
 const i=cmd.to
 if(!s.left||!Number.isInteger(i)||route(s,i).length!==1)return s
 const bonus=i===chest&&!s.loot
 return {...s,camp:null,foe:enemyAt(s,i)?s.foe:release(s.foe,i),watch:enemyAt(s,i)?s.watch:release(s.watch,i),pos:i,seen:reveal(i,s.seen),left:Math.min(12,s.left-1+(bonus?3:0)),
   orb:s.orb||i===nest,loot:s.loot||bonus,mine:s.mine||i===mine&&!enemyAt(s,i),mill:s.mill||i===mill&&!enemyAt(s,i),
   gold:s.gold+(bonus?daily.gold:0),wood:s.wood+(bonus?daily.wood:0)}
}
function valid(s){
 return !!s&&s.version===12&&(s.patrolWins===undefined||Number.isSafeInteger(s.patrolWins)&&s.patrolWins>=0&&s.patrolWins<=2*s.day)&&(s.camp==null||s.camp===s.pos&&[citadel,keep2].includes(s.pos))&&s.mapNumber===mapNumber&&(s.taken===undefined||Array.isArray(s.taken)&&new Set(s.taken).size===s.taken.length&&s.taken.every(i=>sites.has(i)))&&sides.every(k=>rivalOK(s[k],k))&&!s.foe.held.some(i=>s.watch.held.includes(i))&&typeof s.conquest==="boolean"&&(!s.conquest||s.done&&castles(s)===2)&&validTreasure(s)&&allowed(s,s.kit)&&isLine(s.line)&&validTown(s)&&typeof s.defeated==='boolean'&&(!s.defeated||s.orb)&&Number.isInteger(s.pos)&&tiles[s.pos]===-1&&
 ['orb','loot','done','mine','mill'].every(k=>typeof s[k]==='boolean')&&
 ['day','left','gold','wood'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.day>=1&&s.left<=12&&
 Array.isArray(s.seen)&&s.seen.length===N*N&&s.seen.every(x=>typeof x==='boolean')&&s.seen[s.pos]&&
 (!s.done||s.conquest||s.pos===guard&&s.orb&&s.defeated)
}

// Rival owns its own treasury. Exploration flags remain permanent.
// One world per expedition. Its number is sufficient to reconstruct it offline.
// Append only after seed-based placement so established expeditions keep their landmarks.
const northlands=[
 {name:'Белый перевал',goal:key(5,5),via:key(6,9),hall:'Зимний чертог',army:[20,5,20,6],gold:100,wood:6},
 {name:'Янтарные пески',goal:key(33,7),via:key(28,17),hall:'Храм песков',army:[21,7,21,8,8],gold:180,wood:2}
]
function addNorth(){
 const lanes=[
  [[6,9],[5,7],[5,5],[8,4],[8,7],[6,9]],
  [[5,5],[2,7],[3,10],[6,9]],
  [[28,18],[28,11],[31,9],[33,7],[36,6],[36,10],[31,9]],
  [[28,11],[24,9],[25,6],[29,4],[33,7]]
 ]
 roads.push(...lanes)
 for(let i=0;i<tiles.length;i++){
  const x=X(i),y=Y(i)
  if(y>19)continue
  if(tiles[i]===-2&&!(x===28&&y>=13&&y<=16))continue
  if(lanes.some(line=>dist(x,y,line)<1.12))tiles[i]=-1
 }
 northlands.forEach((zone,index)=>sites.set(zone.goal,{...zone,name:zone.hall,type:'hall',region:index}))
 for(const [x,y,name,gold,wood,steps] of [
  [2,7,'Запасы дровосеков',0,4,0],[8,4,'Ледниковый ключ',0,0,4],
  [25,6,'Караванное золото',85,0,0],[36,10,'Оазис',0,0,4]]){
   sites.set(key(x,y),{name,gold,wood,steps,type:steps?'spring':wood?'wood':'gold'})
 }
}

function makeWorld(number){
 let v=number
 function next(){
  v=(v+0x6D2B79F5)>>>0
  let n=Math.imul(v^(v>>>15),v|1)
  n^=n+Math.imul(n^(n>>>7),n|61)
  return ((n^(n>>>14))>>>0)/4294967296
 }
 const pick=list=>list[Math.floor(next()*list.length)]
 function shuffle(list){
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(next()*(i+1));[list[i],list[j]]=[list[j],list[i]]
  }
  return list
 }
 const id=pair=>key(...pair)
 for(let trial=0;trial<50;trial++){
  const a=pick([[10,11],[11,11],[12,11],[11,12]])
  const b=pick([[10,14],[11,15],[12,15],[11,14]])
  const c=pick([[19,17],[20,17],[20,16],[19,16]])
  const d=pick([[18,22],[18,23],[19,22],[19,21]])
  const west=pick([[11,22],[12,23],[11,23],[10,22]])
  const east=pick([[23,22],[22,21],[23,20],[22,23]])
  const hub=[15,17],north=[18,13],pass=[13,20]
  home=id(west)
  const farWest=pick([[4,30],[6,33],[5,31]]),farEast=pick([[34,21],[35,24],[33,23]])
  ;[keep2,citadel]=shuffle([id(farWest),id(farEast)])
  ;[mine,mill,nest,chest]=shuffle([a,b,c,d].map(id))
  names=new Map([[nest,'Гнездо Скакуна'],[guard,'Страж шлюза'],[home,'Лесной штаб'],[chest,'Сундук'],[mine,'Шахта'],[mill,'Лесопилка']])
  outposts=[mine,mill]
  const cross=pick([[14,12],[15,13],[14,13]])
  roads=[
   [west,[12,21],pass,hub],
   [a,cross,north],
   [b,[13,pick([15,16,17])],hub],
   [hub,[17,pick([16,17,18])],c],
   [c,[22,18],east],
   [west,[15,pick([22,23,24])],d,east],
   [c,[pick([18,19,20]),19],d],
   [a,[8,12],[6,9]],[west,[7,26]],[east,[26,23],[28,18]]
  ]
  roads.push(next()<.5?[a,b]:[a,[9,13],b])
  roads.push(next()<.5?[hub,cross]:[b,cross])
  roads.push(next()<.5?[north,c]:[north,[16,15],hub])
  if(next()<.5)roads.push([[12,21],[14,22],d])
  roads.push([[7,26],farWest,[11,34],[19,32],[26,34],[33,31],farEast],
    [east,[27,22],[31,20],farEast],[d,[20,27],[19,32]],[east,[25,27],[33,31]],
    [[7,26],[13,27],[20,27],[25,27],[29,25],farEast])
  tiles=buildTiles(next)
  const initial={...fresh(),seen:tiles.map(()=>true)}
  const goals=[...names.keys(),citadel,keep2]
  if(goals.some(i=>!route(initial,i).length))continue
  if(outposts.some(i=>!enemyPath(citadel,i).length)||!enemyPath(mine,mill).length)continue
  const spots=[],occupied=[start,...goals,gate,key(13,20)]
  for(let y=11;y<=23;y++)for(let x=9;x<=22;x++){
   const i=key(x,y)
   if(tiles[i]!==-1||bank(x,y)<.38||!initial.seen[i])continue
   if(occupied.some(j=>Math.hypot(x-X(j),y-Y(j))<1.8||x===X(j)&&y===Y(j)-2))continue
   spots.push(i)
  }
  sites=new Map()
  for(const data of shuffle([...catalog])){
   const i=shuffle(spots).find(i=>[...sites.keys()].every(j=>Math.hypot(X(i)-X(j),Y(i)-Y(j))>=1.9)&&route(initial,i).length)
   if(i===undefined)break
   sites.set(i,data)
  }
  if(sites.size===catalog.length){
   if(outposts.some(j=>!enemyPath(keep2,j,citadel).length||!enemyPath(citadel,j,keep2).length)||!enemyPath(mine,mill,keep2).length||!enemyPath(mine,mill,citadel).length)continue
   const extras=[[7,26],[13,27],[20,27],[25,27],[29,25],[31,20],[11,34],[19,32],[26,34],[33,31]]
   const prizes=shuffle([...catalog,catalog[4]])
   for(const xy of extras)sites.set(id(xy),prizes.pop())
   if([...sites.keys()].some(i=>!route(initial,i).length))continue
   {
    addVaults(initial)
    addNorth()
    mapNumber=number;return
   }
  }
 }
 throw Error('Не удалось построить маршруты')
}

const sides=['foe','watch']
const commanders={
 foe:{title:'Маршал Роя',skill:'Медный натиск',effect:'Бойцы переднего ряда патруля получают +1 к атаке.',tactic:'Идёт к вашей шахте или лесопилке по 3 клетки за ход вместо 2.'},
 watch:{title:'Капитан Стражи',skill:'Щит реки',effect:'Боец патруля с наименьшим здоровьем получает +4 здоровья.',tactic:'Возвращается охранять занятую шахту, когда вы в 5 клетках от неё.'}
}
function patrolLeader(s){
 const k=ownerAt(s,s.pos)
 return k&&s.pos!==base(k)?k:null
}
function leadPatrol(b,k){
 if(!k)return
 const patrol=living(b,1)
 if(k==='foe'){
  for(const u of patrol)if(u.front)u.atk++
 }else if(k==='watch'&&patrol.length){
  const ally=patrol.reduce((a,u)=>u.hp<a.hp?u:a)
  ally.hp+=4;ally.max+=4
 }
}
function patrolPlan(s,k){
 const r=s[k],primary=k==='foe'?mill:mine
 const open=[primary,...outposts.filter(i=>i!==primary)].filter(i=>!r.held.includes(i)&&i!==s.pos)
 const owned=i=>(i===mine?s.mine:s.mill)&&!captured(s,i)
 if(k==='foe'){
  const raid=open.find(owned)
  if(raid!==undefined)return {goal:raid,steps:3,report:'Налёт · '+label(raid)+' · 3 клетки за ход.'}
 }else if(r.held.includes(mine)&&s.pos!==mine&&Math.hypot(X(mine)-X(s.pos),Y(mine)-Y(s.pos))<=5){
  return {goal:mine,steps:2,report:r.pos===mine?'Охраняет шахту.':'Возвращается к шахте.'}
 }
 const goal=open[0]??base(k)
 return {goal,steps:2,report:goal===r.pos?'На страже.':'Цель — '+label(goal).toLowerCase()+'.'}
}

const titles={foe:'Медный Рой',watch:'Речная стража'}
const base=k=>k==='foe'?citadel:keep2
const forces={foe:[7,7,7,8,8],watch:[5,3,5,6,2]}
function newFoe(k='foe'){
 const pos=base(k)
 return {pos,goal:k==='foe'?mill:mine,level:1,gold:0,wood:0,army:forces[k].slice(0,2),held:[],trail:[],lost:false,rest:0,report:'Патруль готов к выходу.'}
}
const ownerAt=(s,i)=>sides.find(k=>!s[k].lost&&(base(k)===i||!s[k].rest&&s[k].pos===i))
const enemyAt=(s,i)=>!!ownerAt(s,i)
const clash=s=>enemyAt(s,s.pos)
const captured=(s,i)=>sides.some(k=>s[k].held.includes(i))
const castles=s=>sides.filter(k=>s[k].lost).length
const label=i=>i===citadel?'Крепость Роя':i===keep2?'Речной замок':i===mine?'Шахта':i===mill?'Лесопилка':'Патруль'
const garrison=(s,k)=>forces[k].map((v,i)=>v+(!s[k].rest?([1,3,0].slice(0,Math.min(3,s[k].level+(k==="watch"?1:0))).includes(i)?100:0):0))
function defense(s){
 const k=ownerAt(s,s.pos)
 return s.pos===base(k)?garrison(s,k):s[k].army
}
function enemyPath(p,t,avoid){
 const seen=tiles.map((_,i)=>![guard,chest,nest,home,avoid].includes(i))
 return route({pos:p,seen,orb:true,mine:true,mill:true,loot:true},t)
}
const rivalIncome=r=>({gold:25+10*r.level+(r.held.includes(mine)?55:0),wood:1+(r.held.includes(mill)?2:0)})
const release=(r,i)=>({...r,held:r.held.filter(j=>i!==j)})
function rivalDay(s){
 const next={...s}
 const reports=[]
 for(const k of sides){
  const old=s[k]
  if(old.lost)continue
  const inc=rivalIncome(old)
  const r=next[k]={...old,gold:old.gold+inc.gold,wood:old.wood+inc.wood,held:old.held.slice(),army:old.army.slice(),trail:[]}
  if(r.level<3&&r.gold>=65*r.level&&r.wood>=2*r.level){
   r.gold-=65*r.level;r.wood-=2*r.level;r.level++
  }else if(r.army.length<r.level+2&&r.gold>=45){
   r.gold-=45;r.army.push(forces[k][r.army.length])
  }
 }
 for(const k of s.day%2?sides:sides.slice().reverse()){
  const other=k==='foe'?'watch':'foe',r=next[k],o=next[other]
  if(r.lost)continue
  if(r.rest){
   if(s[k].rest)r.rest--
   r.report=r.rest?'Патруль восстанавливается.':'Новый патруль в крепости.'
   continue
  }
  const decision=patrolPlan(next,k)
  r.goal=decision.goal
  const path=enemyPath(r.pos,r.goal,base(other))
  r.trail=[r.pos]
  r.report=decision.report
  for(const i of path.slice(0,decision.steps)){
   if(i===s.pos||i===base(other))break
   if(!o.lost&&!o.rest&&o.pos===i){
    // Garrisons cannot be attacked by a patrol. Field strength breaks ties for the defender.
    const power=a=>a.army.length*2+a.level
    const winner=power(r)>power(o)?k:other
    const loser=winner===k?other:k
    Object.assign(next[loser],{pos:base(loser),rest:2,army:forces[loser].slice(0,2),trail:[],report:'Патруль разбит.'})
    if(inSight(s,i))reports.push(titles[winner]+' побеждает в стычке.')
    if(loser===k)break
   }
   r.pos=i;r.trail.push(i)
   if(outposts.includes(i)&&!r.held.includes(i)){
    r.held.push(i);if(!o.lost)o.held=o.held.filter(j=>j!==i)
    r.report=label(i)+' под контролем.'
    reports.push(label(i)+' → '+titles[k]+'.');break
   }
  }
 }
 if(outposts.includes(next.pos)&&!clash(next)&&captured(next,next.pos)){
  for(const k of sides)next[k]=release(next[k],next.pos)
  next[next.pos===mill?'mill':'mine']=true
  reports.push(label(next.pos)+' под вашим контролем.')
 }
 next.dispatch=reports.join(' ')||'Крепости под вашим контролем · '+castles(next)+'/2.'
 return next
}
function beatRival(s){
 const i=s.pos,k=ownerAt(s,i),r=s[k]
 if(i===base(k))return {...s,camp:null,[k]:{...r,lost:true,held:[],trail:[],report:'Ваш гарнизон. Доход +30 золота в день.'}}
 return {...s,patrolWins:(s.patrolWins||0)+1,mill:s.mill||i===mill,mine:s.mine||i===mine,[k]:{...release(r,i),pos:base(k),army:forces[k].slice(0,2),trail:[],rest:2,report:'Патруль разбит.'}}
}
function rivalOK(r,k){
 return r&&[1,2,3].includes(r.level)&&[r.gold,r.wood].every(n=>Number.isSafeInteger(n)&&n>=0)&&
 Array.isArray(r.army)&&r.army.length>=2&&r.army.length<=r.level+2&&r.army.every((v,i)=>v===forces[k][i])&&
 Array.isArray(r.held)&&r.held.every(i=>outposts.includes(i))&&typeof r.lost==='boolean'&&(!r.lost||!r.held.length)&&typeof r.report==='string'&&
 [0,1,2].includes(r.rest)&&Array.isArray(r.trail)&&r.trail.length<=(k==="foe"?4:3)&&Number.isInteger(r.pos)&&tiles[r.pos]===-1
}
// Adapter for the standalone build. Never reads Idle II storage.
const SAVE_KEY='campaign.v12'
const randomMap=()=>1+Math.floor(Math.random()*999999)
const isMap=n=>Number.isInteger(n)&&n>0&&n<=999999
let storageOK=true,resumed=false
function loadGame(){
 try{
  let raw=saves.getItem(SAVE_KEY)
  if(raw){const s=JSON.parse(raw);if(isMap(s?.mapNumber))makeWorld(s.mapNumber);if(isMap(s?.mapNumber)&&valid(s)){resumed=true;return s}storageOK=false}
 }catch{storageOK=false}
 makeWorld(randomMap());return fresh()
}
function commit(next,resetSky=false){
 if(state===next)return
 sky.record(state,next,resetSky)
 state=next
 if(storageOK)try{saves.setItem(SAVE_KEY,JSON.stringify(state))}catch{storageOK=false}
}

let state=loadGame(),plan=[],cx=X(state.pos),cy=resumed?Y(state.pos):16.15,w,h,d,unit,scale=1,busy=false,hero=[X(state.pos),Y(state.pos)],hits=[]
const sprites=[[0,35,412,322],[453,23,350,340],[851,50,382,312],[10,438,396,362],[467,419,285,398],[840,410,411,402],[16,900,382,299],[429,867,390,355],[899,916,298,261],[9,22,613,597],[630,24,618,593]]
const surface=document.createElement('canvas'),p=surface.getContext('2d'),U=48
// Fixed geography follows the two keeps, independent of patrols and ownership.
const regions=new Float32Array(N*N)
function province(x,y){
 const reach=i=>Math.min(1,Math.max(0,(12-Math.hypot(x-X(i),y-Y(i))+.58*Math.sin(x*1.3+y*.54)+.35*Math.cos(y*1.6))/6))
 return reach(citadel)-reach(keep2)
}
const trees=new Map()
function foliage(n,zone){
 const id=zone*10+n
 if(!trees.has(id)){
  const [a,b,w,h]=sprites[n],tile=document.createElement('canvas')
  tile.width=w;tile.height=h
  const g=tile.getContext('2d')
  g.drawImage(atlas,a,b,w,h,0,0,w,h)
  const frame=g.getImageData(0,0,w,h),data=frame.data
  for(let j=0;j<data.length;j+=4){
   if(!data[j+3])continue
   const r=data[j],v=data[j+1],b=data[j+2],l=.32*r+.58*v+.1*b
   const t=Math.abs(zone)/4
   const leaf=Math.min(1,Math.max(0,(v-b+10)/40))
   if(zone>0){
    data[j]+=t*(l*(1.06+.61*leaf)-r)
    data[j+1]+=t*(l*(.87-.14*leaf)+Math.max(0,l-115)*.64-v)
    data[j+2]+=t*(l*(.74-.5*leaf)-b)
   }else{
    data[j]+=t*(l*.63+Math.max(0,l-120)*.64-r)
    data[j+1]+=t*(l*1.13-v)
    data[j+2]+=t*(l*1.32-b)
   }
  }
  g.putImageData(frame,0,0);trees.set(id,tile)
 }
 return trees.get(id)
}
function paintDomains(){
 for(let i=0;i<tiles.length;i++)regions[i]=province(X(i),Y(i))
 for(const k of sides){
  const x=X(base(k)),y=Y(base(k)),rust=k==='foe'
  const fade=p.createRadialGradient(x,y,3,x,y,12)
  fade.addColorStop(0,rust?'#904220ff':'#174958ff')
  fade.addColorStop(.48,rust?'#9d572de6':'#245d65ef')
  fade.addColorStop(1,rust?'#a3643000':'#245d6500')
  p.fillStyle=fade;p.fillRect(x-12,y-12,24,24)
  for(let j=0;j<410;j++){
   const u=x+22*roll(j,130)-11,v=y+22*roll(j,131)-11
   if(Math.abs(province(u,v))<roll(j,132))continue
   const r=.2+roll(j,133)*1.24
   const g=p.createRadialGradient(u,v,0,u,v,r)
   const tone=(rust?['#ea982e','#61251e','#351e19']:['#60c5b5','#102d49','#284a5b'])[j%3]
   g.addColorStop(0,tone+'99');g.addColorStop(1,tone+'00')
   p.fillStyle=g;p.fillRect(u-r,v-r,r*2,r*2)
  }
 }
}
function verge(){
 for(let j=0;j<2050;j++){
  const x=roll(j,200)*N,y=roll(j,201)*N,z=province(x,y)
  if(Math.abs(z)<.25+roll(j,202)*.7||dist(x,y,river)<1.28||bank(x,y)<.5)continue
  const road=Math.min(...roads.map(line=>dist(x,y,line)))
  if(road<.44||road>1.42)continue
  for(let k=0;k<6;k++){
   const u=x+roll(j,210+k)*.38,v=y+roll(j,220+k)*.22
   const h=.065+roll(j,230+k)*.19
   if(z>0){
    const r=h*.38
    p.fillStyle='#291b14a8';p.beginPath();p.ellipse(u+.024,v,r*1.32,r*.64,0,0,7);p.fill()
    p.fillStyle=k%2?'#864023':'#a55626';p.beginPath()
    p.moveTo(u-r,v);p.lineTo(u-r*.32,v-r*1.2);p.lineTo(u+r*.7,v-r*.84);p.lineTo(u+r,v);p.lineTo(u,v+r*.26);p.fill()
    p.fillStyle=k%2?'#d68032':'#f8b94b';p.beginPath()
    p.moveTo(u-r,v);p.lineTo(u-r*.32,v-r*1.2);p.lineTo(u+r*.7,v-r*.84);p.lineTo(u,v-r*.55);p.fill()
    p.fillStyle='#ffda87';p.fillRect(u-r*.44,v-r,.027,.027)
   }else{
    const bend=(roll(j,k)-.5)*.22
    p.lineWidth=.024;p.strokeStyle=['#194842','#80aca1','#296770','#5a9685','#173930','#357a77'][k]
    p.beginPath();p.moveTo(u,v);p.quadraticCurveTo(u,v-h*.68,u+bend,v-h);p.stroke()
    if(k%3===0){p.fillStyle='#b5e6ec';p.fillRect(u+bend-.02,v-h-.05,.05,.09)}
   }
  }
 }
}

function land(x,y){
 const edge=.55*Math.sin(x*1.7+y*.4)+.44*Math.cos(y*1.8+x)
 if(x<11.8+y*.12+edge&&y<12.4-.19*x+edge)return 1
 if(x>18+edge&&y<Math.min(13.5,9.2+(x-18)*.39)+edge)return 2
 return 0
}
function battleGround(s,demo){
 const fortress=demo?sides.find(k=>base(k)===s.pos):siegeAt(s)
 if(fortress)return fortress
 return ['forest','snow','sand'][land(X(s.pos),Y(s.pos))]
}
function climates(){
 p.save()
 for(let j=0;j<2;j++){
  const x=j?32:4,y=j?4:3
  p.save();p.translate(x,y);p.scale(j?1.5:1,1)
  const g=p.createRadialGradient(0,0,1,0,0,12)
  const base=j?'#edbd6d':'#dceafa'
  g.addColorStop(0,base);g.addColorStop(.56,base);g.addColorStop(.79,j?'#ce9751ee':'#9abbd4ed');g.addColorStop(1,base+'00')
  p.fillStyle=g;p.fillRect(-13,-13,26,26);p.restore()
 }
 for(let i=0;i<2000;i++){
  const x=roll(i,313)*41-1,y=roll(i,315)*15-1,n=land(x,y)
  if(!n)continue
  const r=.16+roll(i,317)*1.3
  const tint=(n===1?['#ffffff','#7197c4','#c9e2fc']:['#ffdf8b','#b46731','#f0ae5f'])[i%3]
  const g=p.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,tint+'8c');g.addColorStop(1,tint+'00')
  p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)
  if(n===2&&i%3===0){
   p.beginPath();p.moveTo(x-r,y+.22);p.quadraticCurveTo(x,y-.11,x+r,y)
   p.lineWidth=.055;p.strokeStyle='#ffeb9c88';p.stroke()
  }
 }
 p.restore()
}
function northBridge(){
 p.save();p.translate(28,14.25)
 p.fillStyle='#182528aa';p.fillRect(-.43,-1.54,1.05,3.3)
 for(let i=0;i<19;i++){
  const y=-1.59+i*.17
  p.fillStyle=i%2?'#795236':'#916038';p.fillRect(-.47,y,.94,.158)
  p.fillStyle='#d4a361';p.fillRect(-.46,y,.91,.036)
 }
 for(const x of [-.42,.42]){
  p.fillStyle='#412e24';p.fillRect(x-.055,-1.66,.11,3.26)
  p.fillStyle='#d99b52';p.fillRect(x-.045,-1.66,.046,3.26)
  for(let j=0;j<5;j++){
   p.fillStyle='#36251b';p.fillRect(x-.093,-1.7+j*.8,.186,.27)
   p.fillStyle='#f7cc79';p.fillRect(x-.085,-1.7+j*.8,.17,.11)
  }
 }
 p.restore()
}
function wildSprite(n,t,x,y,z){
 const u=t===2?.065:t===1?.12:.06
 ctx.drawImage(shade,x-z*.6,y-z*(u+.23),z*1.2,z*.37)
 if(t===2)ctx.drawImage(shade,x-z*.53,y-.39,z*1.06,.53)
 ctx.drawImage(wildArt,350*t,350*(n-1),350,350,x-z/2,y-z,z,z)
}

function terrain(){
 surface.width=surface.height=U*N;p.scale(U,U);p.translate(.5,.5)
 p.fillStyle='#486e32';p.fillRect(-1,-1,N+2,N+2)
 function wash(x,y,r,color){
  const g=p.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let k=0;k<3200;k++){
  const x=roll(k,1)*(N+1)-1,y=roll(k,2)*(N+1)-1
  wash(x,y,.12+roll(k,3)**2*1.8,['#a7ab4299','#16473acd','#74973498','#273d24a8','#b491474c'][k%5])
 }
 paintDomains()
 for(let i=0;i<tiles.length;i++)if(tiles[i]>=0)wash(X(i),Y(i),1.22,'#102e21d9')
 // Smooth the bends while keeping junctions on the navigation grid.

 p.lineCap=p.lineJoin='round'
 for(let j=0;j<560;j++){
  const x=8+roll(j,81)*16,y=7+roll(j,82)*10
  if(ridge(x,y))wash(x,y,.32+roll(j,88)*.94,j%2?'#5e594694':'#86826274')
 }
 // Build continuous shores around the joined basins and the feeder stream.
 const waterline=(x,y)=>bank(x,y)+.054*Math.sin(6*x+3*y)+.036*Math.cos(9*y-4*x)+.021*Math.sin(15*x+y*17)
 const left=5*U,top=15*U,wide=14*U,high=8*U
 const patch=p.getImageData(left,top,wide,high)
 const zones=[[-.94,[13,53,82]],[-.53,[17,73,102]],[-.29,[20,92,113]],[-.13,[28,112,126]],[-.04,[67,141,140]],[0,[149,192,157]],[.04,[180,160,102]],[.11,[106,111,64]],[.2,[54,85,46]],[.32,[42,82,51]]]
 for(let j=0;j<high;j++)for(let k=0;k<wide;k++){
  const x=(left+k)/U-.5,y=(top+j)/U-.5,i=(j*wide+k)*4
  const edge=waterline(x,y)
  if(edge>.96)continue
  const alpha=Math.min(1,(.96-edge)/.78)
  let index=zones.findIndex(z=>edge<z[0])
  if(index<0)index=zones.length-1
  const [end,b]=zones[index],[start,a]=zones[Math.max(0,index-1)]
  const t=index?Math.min(1,(edge-start)/(end-start)):1
  for(let c=0;c<3;c++)patch.data[i+c]=patch.data[i+c]*(1-alpha)+alpha*(a[c]*(1-t)+b[c]*t)
 }
 p.putImageData(patch,left,top)
 climates()
 const paths=roads.map(line=>pathOf(line,.135))
 for(const [width,color] of [[.54,'#3b391f80'],[.42,'#826039'],[.35,'#ab8150'],[.26,'#bd9867'],[.12,'#b28b5f']]){
  p.lineWidth=width;p.strokeStyle=color
  for(const path of paths)p.stroke(path)
 }
 for(const k of sides){
  const x=X(base(k)),y=Y(base(k)),rust=k==='foe'
  const g=p.createRadialGradient(x,y,4,x,y,11)
  g.addColorStop(0,rust?'#ef9d4d':'#b6c8c7');g.addColorStop(1,rust?'#ef9d4d00':'#b6c8c700')
  p.strokeStyle=g;p.lineWidth=.30
  for(const path of paths)p.stroke(path)
 }
 for(const [i,path] of paths.slice(-4).entries()){
  p.lineWidth=.32;p.strokeStyle=i<2?'#978475':'#ae6737';p.stroke(path)
  p.lineWidth=.20;p.strokeStyle=i<2?'#c8b39c':'#df9c55';p.stroke(path)
 }
 const water=pathOf(river,.14)
 for(const [width,color] of [[2.38,'#253f31'],[2.21,'#797345'],[2.06,'#ae9f6a'],[1.98,'#7cb2a0'],[1.88,'#397f82'],[1.65,'#21637b'],[1.28,'#164d70'],[.86,'#173f62']]){
  p.lineWidth=width;p.strokeStyle=color;p.stroke(water)
 }
 // Render grain and a ragged shoreline into the static terrain only.
 const size=surface.width,src=p.getImageData(0,0,size,size).data,out=p.createImageData(size,size)
 let seed=21971
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
 const field=Float32Array.from({length:65536},()=>rand()-.5)
 const noise=(x,y,step)=>field[(((y/step|0)&255)<<8)+((x/step|0)&255)]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const j=(x+y*size)*4
  const dx=Math.round((rand()-.5)*3+noise(x,y,3)*3)
  const dy=Math.round((rand()-.5)*3+noise(y,x,4)*3)
  const i=x<4||x>=size-4||y<4||y>=size-4?j:j+4*(dx+size*dy)
  const stream=src[i+2]>src[i+1],track=src[i]>src[i+1]
  const light=((rand()-.5)*61+noise(x,y,2)*34+noise(y,x,5)*16)*(stream?.4:track?.81:1)
  out.data[j]=src[i]+light
  out.data[j+1]=src[i+1]+light
  out.data[j+2]=src[i+2]+light*.75
  out.data[j+3]=255
 }
 p.putImageData(out,0,0)
 for(let k=0;k<520;k++){
  const x=roll(k,5)*33,y=roll(k,6)*17
  if(dist(x,y,river)<.82){p.fillStyle='#a4deea66';p.fillRect(x,y,.035+roll(k,3)*.18,.021)}
 }
 for(let k=0;k<3900;k++){
  const x=6+rand()*11.5,y=15.55+rand()*5.8,e=waterline(x,y)
  if(e<-.14){
   p.fillStyle=k%3?'#9edee64d':'#0d334d66'
   p.fillRect(x,y,.035+rand()*.2,.014+rand()*.013)
   if(e>-.35&&k%7===0){
    p.fillStyle='#11382d';p.beginPath();p.ellipse(x,y,.081,.041,0,0,7);p.fill()
    p.fillStyle='#81a53f';p.beginPath();p.ellipse(x,y-.023,.074,.036,0,0,7);p.fill()
   }
  }
  if(e<.025||e>.23||Math.abs(x-13)<.65||Math.sin(x*5+y*4)<-.23)continue
  for(let j=0;j<5;j++){
   const h=.07+rand()*.19,a=x+rand()*.16
   p.strokeStyle=['#273b18','#b9b349','#799133','#456629','#d3c864'][j]
   p.lineWidth=.025;p.beginPath();p.moveTo(a,y);p.lineTo(a+rand()*.13-.065,y-h);p.stroke()
  }
 }
 p.save();p.translate(13,20);p.rotate(-.9)
 p.fillStyle='#1e201cab';p.fillRect(-.77,-.28,1.58,.77)
 for(let j=0;j<11;j++){
  const x=-.77+.14*j
  p.fillStyle='#332219';p.fillRect(x,-.34,.15,.7)
  p.fillStyle=j%3?'#986039':'#ae7945';p.fillRect(x,-.34,.12,.66)
  p.fillStyle='#e2b877';p.fillRect(x,-.34,.028,.64)
 }
 for(const y of [-.32,.32]){
  p.fillStyle='#452e21';p.fillRect(-.8,y-.064,1.6,.116)
  p.fillStyle='#bf8b4c';p.fillRect(-.8,y-.056,1.6,.043)
  for(const x of [-.72,0,.72]){
   p.fillStyle='#38251d';p.fillRect(x-.066,y-.13,.145,.2)
   p.fillStyle='#edc589';p.fillRect(x-.06,y-.13,.12,.076)
  }
 }
 p.restore()
 for(let k=0;k<1650;k++){
  const x=roll(k,61)*N,y=roll(k,62)*N
  if(land(x,y)||bank(x,y)<.46||dist(x,y,river)<1.24||roads.some(line=>dist(x,y,line)<.49))continue
  if(Math.abs(province(x,y))>.45)continue
  const color=['#ffdc71','#e6c3fc','#f48c59','#c4d374','#9ab5ed','#fff4ce'][k%6]
  for(let j=0;j<9;j++){
   const a=x+(roll(k,j+3)-.5)*.56,b=y+(roll(k,j+17)-.5)*.34
   p.fillStyle='#23371c';p.fillRect(a-.035,b,.082,.083)
   p.fillStyle=j%2?'#7eab42':'#639147';p.fillRect(a-.056,b-.02,.084,.057)
   if(k%3!==0){p.fillStyle=color;p.fillRect(a,b-.06,.055,.056)}
  }
 }
 verge();northBridge()
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;d=Math.min(devicePixelRatio,2);canvas.width=w*d;canvas.height=h*d
 unit=Math.max(w/15,h/27)*scale;draw()
}
const fog=document.createElement('canvas');fog.width=fog.height=N*4
let fogState
// Atlas margins measured from the bottom edge to the visible footprint.
const margins=[.025,.05,.051,.058,.028,.045,.094,.054,.084,.025,.022]
const shade=document.createElement('canvas')
shade.width=128;shade.height=128
{
 const c=shade.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#151507dd');g.addColorStop(.44,'#19200f98')
 g.addColorStop(.74,'#24301339');g.addColorStop(1,'#2a321400')
 c.fillStyle=g;c.fillRect(0,0,128,128)
}
function drawSites(){
 for(const [i,a] of sites){
  if(a.type==='hall'&&state.seen[i]){
   const x=X(i),y=Y(i)+.21,z=2.9
   wildSprite(a.region+1,2,x,y,z)
   hits.push([i,x,y,z,z])
   const cleared=state.taken?.includes(i)
   const r=Math.max(.34,12/unit)
   ctx.save();ctx.translate(x+1,y-2.34);ctx.scale(r,r)
   ctx.beginPath();ctx.arc(0,0,1,0,7);ctx.fillStyle=cleared?'#16432d':'#791d15';ctx.fill();ctx.lineWidth=.10;ctx.strokeStyle='#ffdb8b';ctx.stroke()
   ctx.fillStyle='#fff2c3';ctx.font='bold 1.35px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(cleared?'✓':'!',0,0);ctx.restore()
   continue
  }
  if(!state.seen[i]||!discovery(state,i)||i===state.pos)continue
  const x=X(i),y=Y(i),large=a.type==='ruin',z=a.relic?1.85:large?1.5:1
  hits.push([i,x,y+.36,z,a.relic?1.86:large?1.53:1.06])
  ctx.save();ctx.translate(x,y+.25)
  ctx.drawImage(shade,-.69*z,-.28*z,1.38*z,.5*z)
  if(a.relic){
   ctx.drawImage(shade,-1,-.23,2,.37)
   ctx.drawImage(treasureArt,0,0,400,385,-.925,-1.66,1.85,1.78)
  }else if(a.type==='wood'||a.type==='gold'){
   const w=extra.width/2,h=extra.height/2
   ctx.drawImage(extra,a.wood?w:0,h,w,h,-.55,-.87,1.1,1.06)
  }else if(a.type==='pack'){
   const w=faces.width/3,h=faces.height/3
   ctx.beginPath();ctx.arc(0,-.32,.46,0,7);ctx.save();ctx.clip()
   ctx.drawImage(faces,2*w,h,w,h,-.46,-.78,.92,.92);ctx.restore()
   ctx.strokeStyle='#442121';ctx.lineWidth=.11;ctx.stroke()
   ctx.strokeStyle='#e4b06d';ctx.lineWidth=.045;ctx.stroke()
  }else{
   ctx.scale(.025,.025)
   function stone(x,y,w,h){
    ctx.fillStyle='#312b26';ctx.fillRect(x-1,y-1,w+2,h+2)
    ctx.fillStyle='#82786a';ctx.fillRect(x,y,w,h)
    ctx.fillStyle='#d6bd8e';ctx.fillRect(x,y,w,1.6)
    ctx.fillStyle='#504839';ctx.fillRect(x+w-3,y+1,3,h-1)
   }
   if(large){
    const [ax,ay,aw,ah]=sprites[2]
    ctx.drawImage(atlas,ax,ay,aw,ah,-34,-33,55,42)
    stone(-26,-5,50,7);stone(-20,-10,40,5)
    for(const [x,count] of [[-20,5],[8,3],[17,1]]){
     for(let j=0;j<count;j++)stone(x,-16-6*j,10,6)
     stone(x-2,-14-count*6,14,4)
    }
    stone(-21,-51,24,6);stone(-20,-56,15,5)
    for(let j=0;j<32;j++){
     ctx.fillStyle=j%2?'#798527':'#42511c'
     ctx.fillRect(-22+roll(j,2)*13,-53+roll(j,3)*23,3,4)
    }
    stone(-7,-3,8,5);stone(4,1,10,4)
    const [fx,fy,fw,fh]=sprites[0]
    ctx.drawImage(atlas,fx,fy,fw,fh,6,-16,29,23)
   }else{
    for(let j=0;j<4;j++){
     ctx.fillStyle=['#312b23','#baa575','#4e5950','#3ee4df'][j]
     ctx.beginPath();ctx.ellipse(0,-4-j,18-2*j,8-j,0,0,7);ctx.fill()
    }
    const g=ctx.createRadialGradient(0,-21,0,0,-21,24)
    g.addColorStop(0,'#aaffff');g.addColorStop(.42,'#21ecff96');g.addColorStop(1,'#29daff00')
    ctx.fillStyle=g;ctx.fillRect(-25,-46,50,50)
    ctx.fillStyle='#e5ffff';ctx.beginPath();ctx.moveTo(0,-36);ctx.lineTo(6,-22);ctx.lineTo(0,-12);ctx.lineTo(-6,-22);ctx.fill()
    ctx.fillStyle='#0ca5ba';ctx.beginPath();ctx.moveTo(0,-32);ctx.lineTo(4,-22);ctx.lineTo(0,-15);ctx.fill()
   }
  }
  ctx.restore()
 }
}
 function pathOf(line,amp,channel){
  const path=new Path2D()
  path.moveTo(...line[0])
  for(let j=1;j<line.length;j++){
   const a=line[j-2]||line[j-1],b=line[j-1],c=line[j],e=line[j+1]||c
   const vx=c[0]-b[0],vy=c[1]-b[1],len=Math.hypot(vx,vy)
   const count=Math.ceil(len*10)
   for(let k=1;k<=count;k++){
    const t=k/count,u=1-t
    const bend=amp*Math.sin(Math.PI*t)*Math.sin(len*t*2.1+b[1]+b[0]*3)
    const at=q=>b[q]+(c[q]-b[q])*t*t*(3-2*t)+.31*t*u*((c[q]-a[q])*u-(e[q]-b[q])*t)
    const x=at(0)-bend*vy/len,y=at(1)+bend*vx/len;path.lineTo(x,y);if(channel)channel.push([x,y])
   }
  }
  return path
 }
// Camera-relative effects. The static map owns all hit tests and the fog.
function createLandscape(){
 const channel=[river[0]]
 pathOf(river,.14,channel)
 const layer=document.createElement('canvas'),g=layer.getContext('2d')
 layer.id='landscape';layer.setAttribute('aria-hidden','true')
 layer.style.cssText='position:absolute;inset:0;pointer-events:none'
 canvas.after(layer)
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),keyName='fellaria.landscape.v1'
 const grass=[],streams=[]
 let enabled=true,frame=0,last=0
 try{enabled=saves.getItem(keyName)!=='off'}catch{}
 function trace(points,width,count,velocity){
  const lines=[]
  let length=0
  points.slice(1).forEach(([b,d],i)=>{
   const [x,y]=points[i],l=Math.hypot(b-x,d-y)
   lines.push({x,y,dx:(b-x)/l,dy:(d-y)/l,start:length,end:length+l})
   length+=l
  })
  for(let i=0;i<count;i++)streams.push({lines,length,start:roll(i,82)*length,offset:(roll(i,91)-.5)*width,speed:velocity*(.6+roll(i,93)*.7),phase:i*2.4})
 }
 trace(channel,1.08,196,.61);trace(brook,.14,26,.38)
 function visible(x,y){
  return Math.abs(x-cx)<w/(2*unit)+.4&&Math.abs(y-cy)<h/(2*unit)+.4&&x>=0&&y>=0&&x<N-.5&&y<N-.5&&state.seen[key(Math.round(x),Math.round(y))]
 }
 function blocked(x,y,pad){
  return hits.some(([,a,b,z,h])=>Math.abs(x-a)<z*.51+pad&&y>=b-h-.1&&y<=b+pad)
 }
 function ripple(x,y,dx,dy,t,len){
  if(!visible(x,y)||Math.hypot(x-hero[0],y-hero[1])<.7)return
  if(blocked(x,y,.06))return
  if(Math.abs(x-X(gate))<1.45&&y<=Y(gate)+.42&&y>Y(gate)-3.5)return
  g.globalAlpha=.12+.5*Math.pow(Math.sin(t),4)
  g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*len,y+dy*len);g.stroke()
 }
 function water(t){
  g.save();g.strokeStyle='#bcf6ff';g.lineWidth=Math.max(.026,.95/unit);g.lineCap='round'
  for(const f of streams){
   const pos=(f.start+t*f.speed)%f.length
   let lo=0,hi=f.lines.length-1
   while(lo<hi){const mid=(lo+hi)>>1;if(f.lines[mid].end>pos)hi=mid;else lo=mid+1}
   const L=f.lines[lo]
   const x=L.x+(pos-L.start)*L.dx-f.offset*L.dy,y=L.y+(pos-L.start)*L.dy+f.offset*L.dx
   ripple(x,y,L.dx,L.dy,t*1.6+f.phase,.1+.12*Math.pow(Math.cos(f.phase),2))
  }
  for(const [a,b,rx,ry] of pools){
   for(let j=0;j<14;j++){
    const x=a+rx*(roll(j,42)-.5)*1.2+.09*Math.sin(t+j),y=b+ry*(roll(j,47)-.5)*1.1
    ripple(x,y,1,0,t*1.26+j*2,.15)
   }
  }
  g.restore()
 }
 function pennant(x,y,size,dir,blue,phase,t){
  g.save();g.translate(x,y);g.scale(size*dir,size<.5?.65:size)
  g.fillStyle='#6a3616';g.fillRect(-.042,-.05,.084,.72)
  g.fillStyle='#ffd37d';g.fillRect(-.025,-.05,.035,.72);g.beginPath();g.arc(0,-.055,.062,0,7);g.fill()
  const edge=u=>u*(.13*Math.sin(t*3.6+phase-u*6)+.09)+.06*Math.sin(u*7-t*3.6+phase)
  for(let j=0;j<20;j++){
   const u=j/20,v=(j+1)/20,a=edge(u),b=edge(v),thick=.43-.17*u
   const light=40+13*Math.sin(7*u-t*3.6+phase)
   g.fillStyle='hsl('+(blue?211:6)+' 82% '+light+'%)'
   g.beginPath();g.moveTo(u,a);g.lineTo(v+.018,b);g.lineTo(v+.018,b+thick);g.lineTo(u,a+thick);g.fill()
   g.fillStyle='#ffd781';g.fillRect(u,a,.058,.032)
  }
  g.restore()
 }
 const puff=document.createElement('canvas');puff.width=puff.height=48
 const pc=puff.getContext('2d'),mist=pc.createRadialGradient(24,24,0,24,24,24)
 mist.addColorStop(0,'#fff5db');mist.addColorStop(.56,'#deded5aa');mist.addColorStop(1,'#cecfc000')
 pc.fillStyle=mist;pc.fillRect(0,0,48,48)
 function houses(t){
  if(state.seen[gate]&&(!state.done||state.conquest)){
   const ax=X(gate)+.33,ay=Y(gate)-1.4
   g.save();g.lineWidth=.029;g.strokeStyle='#cafaff'
   for(let j=0;j<16;j++){
    const u=roll(j,25),v=(t*1.68+roll(j,99))%1
    const x=ax+(u-.5)*.48+(1-v)*.18,y=ay-(1-v)*.61
    g.globalAlpha=.75*Math.sin(Math.PI*v)
    g.beginPath();g.moveTo(x,y);g.lineTo(x-.026,y+.09);g.stroke()
   }
   g.restore()
  }
  if(state.seen[mill]){
   const x=X(mill)-.55,y=Y(mill)+.22-2.65*593/618*.81
   g.save()
   for(let j=0;j<13;j++){
    const f=(t*.34+j/13)%1,r=.1+f*.36
    const drift=f*(.79+.21*Math.sin(t*1.7+f*6))+.05*Math.sin(f*10+t)
    g.globalAlpha=.39*(1-f)*Math.min(1,f*12)
    g.drawImage(puff,x+drift-r,y-f*1.75-r,2*r,2*r)
   }
   g.restore()
  }
  if(state.seen[home])pennant(X(home)+.176,Y(home)+.22-3.25*362/396*.776,.412,1,false,1,t)
  for(const k of sides){
   const i=base(k)
   if(!state.seen[i])continue
   const blue=k==='watch',z=blue?3.48:3.25
   for(const dir of [-1,1]){
    const x=X(i)+dir*z*(blue?.306:.33),y=Y(i)+.12-z*(blue?.84:.735)
    pennant(x,y,.59,dir,blue,dir*.27,t)
   }
  }
 }
 function wind(t){
  g.save();g.lineWidth=.036;g.lineCap='round'
  for(const [x,y,seed] of grass){
   if(!visible(x,y)||Math.hypot(x-hero[0],y-hero[1])<.68)continue
   if(blocked(x,y,.45)||blocked(x,y-.83,.46))continue
   const gust=.08*Math.sin(t*2.4+x*.78+y)+.04*Math.sin(t*4+seed)
   for(let j=-2;j<=2;j++){
    const a=x+j*.041
    g.strokeStyle=j%2?'#517a24':'#adbe4b'
    g.beginPath();g.moveTo(a,y);g.quadraticCurveTo(a,y-.09,a+j*.05+gust,y-.29+.053*Math.abs(j));g.stroke()
   }
   const f=(t*.32+seed)%1
   g.save();g.translate(x-.25+f*.55+.16*Math.sin(8*f),y-1.18+f*1.09);g.rotate(t*2.7+seed)
   g.globalAlpha=.95*Math.sin(Math.PI*f);g.fillStyle=seed>.5?'#f9bf37':'#cadd52'
   g.beginPath();g.ellipse(0,0,.078,.036,0,0,7);g.fill();g.restore()
  }
  g.restore()
 }
 function paint(now){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,layer.width,layer.height)
  const ratio=layer.width/w
  g.setTransform(unit*ratio,0,0,unit*ratio,ratio*(w/2-cx*unit),ratio*(h/2-cy*unit))
  const t=now/1000
  water(t);wind(t);houses(t)
 }
 function tick(now){
  if(now-last>=49){paint(now);last=now}
  frame=requestAnimationFrame(tick)
 }
 function sync(){
  const pause=!enabled||motion.matches||document.hidden||!w||!el('arena').hidden||!!document.querySelector('dialog[open]')
  layer.hidden=!!pause;layer.style.display=pause?'none':'block'
  if(pause){cancelAnimationFrame(frame);frame=0;return}
  const ratio=Math.min(d,1.5)
  if(layer.width!==Math.round(w*ratio)||layer.height!==Math.round(h*ratio)){
   layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio)
  }
  paint(performance.now())
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function settings(container){
  const b=document.createElement('button')
  function label(){
   b.disabled=motion.matches;b.setAttribute('aria-pressed',String(enabled&&!motion.matches))
   b.textContent=motion.matches?'Движение отключено в системе':enabled?'Карта · анимация вкл.':'Карта · анимация выкл.'
  }
  b.id='animateMap';b.onclick=()=>{enabled=!enabled;try{saves.setItem(keyName,enabled?'on':'off')}catch{}label();sync()}
  label();container.append(b)
  b.refresh=label
 }
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
 new MutationObserver(sync).observe(el('arena'),{attributes:true,attributeFilter:['hidden']})
 motion.addEventListener('change',()=>{sync();el('animateMap')?.refresh()})
 document.addEventListener('visibilitychange',sync)
 return {grass,sync,settings}
}
const landscape=createLandscape()

// Visual clock only. Bonus movement never rewinds the sky.
function createSky(){
 const clockKey=SAVE_KEY+'.light',pref='fellaria.daylight.v1'
 const stamp=s=>[s.mapNumber,s.day,s.pos,s.left].join('/')
 let enabled=true,steps=12-state.left
 try{
  enabled=saves.getItem(pref)!=='fixed'
  const old=JSON.parse(saves.getItem(clockKey))
  if(resumed&&old?.stamp===stamp(state)&&Number.isInteger(old.steps)&&old.steps>=steps&&old.steps<=12)steps=old.steps
 }catch{}
 let prior=steps
 function record(s,next,reset){
  prior=steps
  steps=advanceLight(steps,s,next,reset)
  if(storageOK)try{saves.setItem(clockKey,JSON.stringify({stamp:stamp(next),steps}))}catch{}
 }
 function label(){
  const title=enabled?(steps<3?'Рассвет':steps<8?'День':steps<11?'Закат':'Ночь'):''
  const tag=el('skyPhase')
  if(tag.textContent!==title)tag.textContent=title
  tag.hidden=!enabled
 }
 function settings(panel){
  const b=document.createElement('button')
  b.id='cycleLight';b.style.margin='6px 0'
  function render(){
   b.textContent=enabled?'Смена времени суток включена':'Постоянный дневной свет'
   b.setAttribute('aria-pressed',String(enabled))
  }
  b.onclick=()=>{
   enabled=!enabled
   try{saves.setItem(pref,enabled?'auto':'fixed')}catch{}
   render();label();draw()
  }
  render();panel.append(b)
 }
 function light(x,y,r,power,cold=false){
  const glow=ctx.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,cold?'#ecffff':'#fffaca')
  glow.addColorStop(.09,cold?'#97faffee':'#ffd368fa')
  glow.addColorStop(.26,cold?'#49dbff99':'#ff942499')
  glow.addColorStop(.59,cold?'#1286ff38':'#ff651434')
  glow.addColorStop(1,'#00000000')
  ctx.globalAlpha=power;ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function windows(id,z,ratio,top,points,power,cold=false){
  if(!state.seen[id])return
  const x=X(id),y=Y(id)+top
  if(Math.abs(cx-x)>w/unit/2+4||Math.abs(cy-y)>h/unit/2+5)return
  for(const [u,v,r] of points)light(x+(u/300-.5)*z,y+v/260*z*ratio,r,power,cold)
 }
 function paint(f){
  label()
  if(!enabled)return
  const time=prior+(steps-prior)*f
  const clamp=n=>Math.max(0,Math.min(1,n))
  const dawn=clamp(1-time/3.4),night=clamp((time-9)/2.5),dusk=clamp((time-7)/2)*(1-night)
  if(!dawn&&!night&&!dusk)return
  ctx.save()
  const l=cx-w/(2*unit),top=cy-h/(2*unit),width=w/unit,height=h/unit
  function wash(mode,amount,colors){
   if(!amount)return
   const g=ctx.createLinearGradient(l,top,l+width,top+height*.7)
   colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
   ctx.globalCompositeOperation=mode;ctx.globalAlpha=amount;ctx.fillStyle=g
   ctx.fillRect(l-1,top-1,width+2,height+2)
  }
  wash('multiply',dawn,['#fff2b6','#ffd5bd','#b1add9'])
  wash('screen',dawn*.42,['#ffcf7f','#b84a26','#331849'])
  wash('multiply',dusk,['#aa7596','#f18a68','#ffd381'])
  wash('screen',dusk*.31,['#412054','#b53518','#ffa133'])
  wash('multiply',night,['#6877bd','#565e93','#424779'])
  wash('screen',night*.48,['#1e5190','#0a2658','#041533'])
  ctx.globalCompositeOperation='screen'
  const power=night*.97+dusk*.61+dawn*.38
  windows(home,3.25,362/396,.22-3.25*362/396,[[167,123,.53],[207,153,.4],[130,131,.38],[233,127,.39],[156,171,.54],[192,172,.39]],power)
  windows(mill,2.65,593/618,.22-2.65*593/618,[[194,106,.53],[97,118,.43],[159,146,.37],[241,155,.43]],power)
  windows(mine,2.75,597/613,.22-2.75*597/613,[[242,141,.56],[110,154,.45],[179,169,.69]],power)
  for(const k of sides){
   const blue=k==='watch',z=blue?3.48:3.25
   windows(base(k),z*640/448,.9,.12-z,blue?[[150,16,.85],[150,125,.39],[112,151,.38],[188,151,.38]]:[[150,99,.77],[79,133,.47],[221,133,.47],[150,180,.62]],power,blue)
  }
  if(night)light(hero[0],hero[1]-.27,1.38,night*.34)
  ctx.restore()
 }
 return {record,paint,settings}
}
const sky=createSky()

function draw(progress=1){
 landscape.grass.length=0
 let ax=w/unit/2,ay=h/unit/2
 cx=Math.max(ax-.5,Math.min(N-.5-ax,cx));cy=Math.max(ay-.5,Math.min(N-.5-ay,cy))
 ctx.setTransform(d*unit,0,0,d*unit,d*(w/2-cx*unit),d*(h/2-cy*unit))
 ctx.drawImage(surface,-.5,-.5,N,N);hits=[]
 const visible=(x,y)=>Math.abs(cx-x)<ax+3&&Math.abs(cy-y)<ay+4
  const badges=[]
  function pin(i,z){
  const owned=!captured(state,i)&&(i===mill?state.mill:i===mine?state.mine:i===nest?state.orb:state.defeated)
  const r=Math.max(.25,9/unit),x=X(i)+z*.31,y=Y(i)-z*.69
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.lineWidth=1.6/unit;ctx.fillStyle=owned?'#174934':'#20333e';ctx.fill();ctx.strokeStyle=owned?'#cafa95':'#ffe08e';ctx.stroke()
  ctx.font='bold '+(1.42*r)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ctx.strokeStyle;if(owned){
   ctx.beginPath();ctx.moveTo(x-.52*r,y);ctx.lineTo(x-.14*r,y+.36*r);ctx.lineTo(x+.52*r,y-.42*r)
   ctx.lineWidth=2/unit;ctx.lineCap='round';ctx.stroke()
  }else if(i===mill||i===mine){ctx.lineWidth=.18*r;ctx.beginPath();ctx.moveTo(x-.48*r,y);ctx.lineTo(x+.48*r,y);ctx.moveTo(x,y-.48*r);ctx.lineTo(x,y+.48*r);ctx.stroke()}else ctx.fillText(i===guard?'!':'?',x,y)
  ctx.restore()
 }

 function sprite(n,x,y,size,i,zone=0){
  const [a,b,l,m]=sprites[n],height=size*m/l
  const foot=y-height*margins[n]
  if(n!==5){
   const radius=size*(n===4?.39:n===7?.49:.57)
   const depth=size*(n===4?.095:n<=2?.147:.156)
   ctx.drawImage(shade,x-radius,foot-depth*1.36,2*radius,2*depth)
  }
  if(zone)ctx.drawImage(foliage(n,zone),x-size/2,y-height,size,height)
  else ctx.drawImage(n>=9?extra:atlas,a,b,l,m,x-size/2,y-height,size,height)
  if(i!=null)hits.push([i,x,y,size,height])
 }
 for(let i=0;i<tiles.length;i++){
  let x=X(i),y=Y(i)
  if(!visible(x,y)||!state.seen[i])continue
  const n=land(x,y)
  if(tiles[i]>=0&&n){
   const mountain=n===1?tiles[i]===2:roll(i,2)<.65
   if(n===2&&roll(i,31)<.42){wildSprite(n,mountain?1:0,x,y+.31,.78+roll(i,33)*.33);continue}
   const z=(mountain?1.48:1.12)+roll(i,13)*.69
   wildSprite(n,mountain?1:0,x+roll(i,3)*.36-.18,y+.42,z)
   continue
  }
  if(tiles[i]>=0&&ridge(x,y)&&(tiles[i]===2||roll(i,14)>.24)){
   const z=1.48+roll(i,2)*.61
   ctx.save();ctx.translate(x,y+.5);ctx.scale(roll(i,8)>.5?1:-1,1.18+roll(i,7)*.42)
   sprite(2,0,0,z);ctx.restore()
   if(roll(i,9)<.6)sprite(1,x+.27,y+.51,.88)
   continue
  }
  if(tiles[i]>=0&&bank(x,y)<.64){
   if(bank(x,y)>.33)sprite(0,x,y+.14,.84)
   continue
  }
  if(tiles[i]===0&&roll(i,739)<.62)landscape.grass.push([x+.43,y+.49,roll(i,881)])
  const zone=Math.round(regions[i]*(.68+roll(i,401)*.32)*4)
  if(tiles[i]>=0&&roll(i,6)<.54)sprite(roll(i,7)<.72?1:0,x-.42,y+.23,.84+roll(i,8)*.56,null,zone)
  if(tiles[i]>=0)sprite(tiles[i],x+roll(i,1)*.24-.12,y+.55,1.48+roll(i,3)*.7,null,zone)
 }
 for(let [i,n,z] of [[mine,9,2.75],[mill,10,2.65],[gate,5,3.2],[guard,7,1.85],[nest,6,2],[chest,8,1.23],[home,3,3.25]]){
  if(state.defeated&&i===guard||state.done&&!state.conquest&&i===gate)continue; if(!state.seen[i]||i===chest&&state.loot)continue
  if(i===gate){
   // The spillway sits upstream on the opposite bank.
   sprite(n,X(i)+.67,Y(i)-1.18,z,guard)
  }else sprite(n,X(i),Y(i)+.22,z,i)
  if(i===mill||i===mine||i===guard||i===nest)badges.push(()=>pin(i,z))
  if(i===home)badges.push(()=>{
   const x=X(i)+z*.27,y=Y(i)-z*.62,r=Math.max(.28,10/unit)
   ctx.save();ctx.translate(x,y);ctx.scale(r,r)
   ctx.beginPath();ctx.moveTo(-1,-1);ctx.lineTo(1,-1);ctx.lineTo(1,.7);ctx.lineTo(0,1.2);ctx.lineTo(-1,.7);ctx.closePath()
   ctx.fillStyle='#8f2821';ctx.fill();ctx.lineWidth=.13;ctx.strokeStyle='#ffe4a0';ctx.stroke()
   ctx.fillStyle='#fff4c6';ctx.font='bold 1.1px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(['','I','II','III'][state.level],0,0)
   ctx.restore()
  })
 }
 if(state.done&&!state.conquest){
  ctx.save()
  ctx.translate(X(gate)-.25,Y(gate)+.35);ctx.rotate(.48)
  for(let j=0;j<8;j++){
   ctx.fillStyle='#51594b';ctx.fillRect(-.64,-j*.4,1.28,.37)
   ctx.fillStyle=j%2?'#d6d4ad':'#bdc6b0';ctx.fillRect(-.64,-j*.4,1.28,.29)
   ctx.fillStyle='#fffad9';ctx.fillRect(-.64,-j*.4,1.28,.05)
  }
  const g=ctx.createRadialGradient(0,-2.9,0,0,-2.9,1.3)
  g.addColorStop(0,'#ffffedd9');g.addColorStop(1,'#fffbc000');ctx.fillStyle=g;ctx.fillRect(-1.4,-4.3,2.8,2.8)
  ctx.restore()
 }
 if(fogState!==state){fogState=state
 const f=fog.getContext('2d');f.fillStyle='#102b40';f.fillRect(0,0,N*4,N*4)
 state.seen.forEach((v,i)=>{if(v){let x=X(i)*4,y=Y(i)*4;f.clearRect(x,y,4,4);if(Math.hypot(X(i)-X(state.pos),Y(i)-Y(state.pos))>7){f.fillStyle='#10283a60';f.fillRect(x,y,4,4)}}})
 }
 ctx.save();ctx.filter='blur('+Math.ceil(unit*d*.39)+'px)';ctx.drawImage(fog,-.5,-.5,N,N);ctx.restore()
 drawSites();drawRival(ctx,badges);paintChart(mini)
 sky.paint(progress)
 for(const paintBadge of badges)paintBadge()
 let prev=state.pos
 plan.forEach((i,k)=>{
  ctx.save();ctx.translate(X(i),Y(i));ctx.rotate(Math.atan2(Y(i)-Y(prev),X(i)-X(prev)));ctx.scale(.85,.85)
  ctx.fillStyle=k<state.left?'#69e974':'#ff6150';ctx.strokeStyle='#12241a';ctx.lineWidth=.099;ctx.lineJoin='round'
  ctx.beginPath();ctx.moveTo(-.34,-.11);ctx.lineTo(-.03,-.11);ctx.lineTo(-.03,-.29);ctx.lineTo(.34,0);ctx.lineTo(-.03,.29);ctx.lineTo(-.03,.11);ctx.lineTo(-.34,.11);ctx.closePath();ctx.stroke();ctx.fill();ctx.strokeStyle='#fffaca';ctx.lineWidth=.027;ctx.stroke();ctx.restore();prev=i
 })
 let [x,y]=hero
 ctx.strokeStyle='#ffed86';ctx.lineWidth=.072;ctx.fillStyle='#ffd75a55';ctx.beginPath();ctx.ellipse(x,y,.59,.27,0,0,7);ctx.fill();ctx.stroke()
 const visiting=!busy&&(localAt(state)||state.pos===home||state.pos===mine||state.pos===mill||state.pos===nest||state.pos===guard&&!state.defeated||clash(state))
 sprite(4,x,y+.06,visiting?1.16:1.49)
 landscape.sync()
}
function center(){[cx,cy]=hero;draw()}
function zoom(z,x=w/2,y=h/2){
 const old=unit;scale=Math.max(.91,Math.min(2.45,z));unit=Math.max(w/15,h/27)*scale;cx+=(x-w/2)*(1/old-1/unit);cy+=(y-h/2)*(1/old-1/unit);draw()
}
function choose(px,py){
 if(busy||state.done)return
 const x=cx+(px-w/2)/unit,y=cy+(py-h/2)/unit
 let t=key(Math.round(x),Math.round(y))
 for(const [i,a,b,s,r] of hits)if(Math.abs(x-a)<s*.48&&y>b-r&&y<=b+.2&&true)t=i
 if(t===state.pos&&(names.has(t)||sites.has(t))){plan=[];ui(arrival(t));return}
 if(!state.seen[t])return travel(t)
 plan=route(state,t)
 ui(plan.length?null:t===state.pos?'Отряд уже здесь.':!state.seen[t]?'Впереди туман. Подойдите ближе.':'Проход закрыт. Выберите открытую клетку или объект.')
}
const pointers=new Map()
let dragged=false
function loc(e){let r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function gap(){let [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,loc(e));dragged=pointers.size>1}
canvas.onpointermove=e=>{
 let a=pointers.get(e.pointerId);if(!a)return
 let b=loc(e),dx=b[0]-a[0],dy=b[1]-a[1];if(!dragged&&Math.hypot(dx,dy)<5)return
 dragged=true;let g=pointers.size===2?gap():0;pointers.set(e.pointerId,b)
 if(g){let [v,u]=pointers.values();zoom(scale*gap()/g,(v[0]+u[0])/2,(v[1]+u[1])/2)}
 else{cx-=dx/unit;cy-=dy/unit;draw()}
}
canvas.onpointerup=e=>{if(!dragged&&pointers.size===1)choose(...loc(e));pointers.delete(e.pointerId)}
canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.001),...loc(e))}

const dialog=document.querySelector('dialog')
let loaded=false
const quantities=(g,w)=>[g?g+' зол.':'',w?w+' дер.':''].filter(Boolean).join(' и ')
const missing=()=>quantities(Math.max(0,cost.gold-state.gold),Math.max(0,cost.wood-state.wood))
function objective(){
 if(state.conquest)return 'Долина взята'
 if(state.done)return 'Шлюз открыт'
 if(!state.orb)return 'Найдите медный шар'
 if(!state.defeated)return state.pos===guard?'Победите Стража':'Найдите Стража шлюза'
 if(!ready(state)){
  if(!state.mine&&!state.mill)return 'Займите шахту и лесопилку'
  if(!state.mine)return 'Займите шахту'
  if(!state.mill)return 'Займите лесопилку'
  return 'Нужно ещё '+missing()
 }
 return state.pos===guard?'Почините шлюз':'Вернитесь к шлюзу'
}
function info(i){
 const a=i==null?null:discovery(state,i)
 if(!a&&sites.get(i)?.type==='hall'&&state.taken?.includes(i)&&!enemyAt(state,i))return 'Охрана побеждена'
 if(a)return (a.army?'Бой · ':'')+prize(a)
 if(enemyAt(state,i)&&(inSight(state,i)||siegeAt(state,i))){
  const k=ownerAt(state,i)
  return base(k)===i?titles[k]+' · '+siegeStatus(state,k):commanders[k].title+' · '+commanders[k].skill
 }
 if(localAt(state,i))return label(i)+' · Найм'
 if(captured(state,i))return 'Вернуть под контроль'
 if(i===mine)return state.mine?'Под контролем · +90 зол. в день':'Занять · +90 зол. в день'
 if(i===mill)return state.mill?'Под контролем · +3 дер. в день':'Занять · +3 дер. в день'
 if(i===chest&&!state.loot)return '+90 зол., +3 дер. и до 3 шагов'
 if(i===nest)return state.orb?'Шар найден':'Медный шар'
 if(i===guard)return state.done?'Проход открыт':!state.defeated?'Автобой':'Ремонт · 180 зол. и 6 дер.'
 if(i===home)return stages[state.level-1]
 return ''
}
function arrival(i){
 if(!state.done&&sites.get(i)?.type==='hall'&&state.taken?.includes(i)&&!enemyAt(state,i))return sites.get(i).name+' · Охрана побеждена. Припасы получены.'
 if(state.conquest)return 'Обе крепости ваши. Победа за '+state.day+' дн.'
 if(!state.done&&i===state.pos&&siegeAt(state)){
  const r=state[siegeAt(state)]
  if(r.rest)return 'Патруль разбит. Штурм без элитной охраны · осталось ходов: '+r.rest+'.'
  return needsCamp(state)?'Для штурма проведите ночь у стен или разбейте патруль.':'Осада подготовлена. Можно штурмовать. Если уйдёте, лагерь снимется.'
 }
 if(!state.done&&enemyAt(state,i))return info(i)+(base(ownerAt(state,i))===i?' · Доход +30 золота в день.':' · Победа задержит патруль на два дня.')
 if(!state.done&&[citadel,keep2].includes(i))return label(i)+' · +'+yieldOf(state[localAt(state,i)])+' золота в день. Войдите для найма и строительства.'
 if(state.done)return 'Шлюз открыт! Из воды выступили ступени. Разведка заняла '+state.day+' дн.'
 const a=discovery(state,i)
 if(a)return a.name+' · '+(a.army?'Победа даст '+prize(a):a.steps?(state.left===12?'Запас хода полон':'Восстановить '+Math.min(12-state.left,4)+' из 12 шагов'):prize(a))
 if(i===guard){
  if(!state.orb)return 'На шлюзе спираль. Найдите такой же знак в гнезде Скакуна.'
  if(canFight(state))return 'Страж преградил путь. Расставьте отряды и начните бой. За попытку ресурсы не тратятся.'
  if(!ready(state))return 'Спирали совпали! Для ремонта нужно ещё '+missing()+'.'
  return 'Знак совпал. Ремонт потребует 180 золота и 6 древесины.'
 }
 if(i===nest)return 'Медный шар найден. Нажмите на значок вверху слева, чтобы сменить артефакт.'
 if(i===home)return 'Вы у ворот. Откройте штаб для найма и улучшений.'
 if(i===mine||i===mill)return names.get(i)+' под вашим контролем. '+(i===mine?'Каждое утро +90 золота.':'Каждое утро +3 древесины.')
 return ''
}
function ui(note){
 const leader=el('leaderBtn')
 book.icon(leader,state.kit.item)
 leader.disabled=state.done
 const open=unspent(state)
 leader.classList.toggle('ready',open>0)
 leader.firstElementChild.textContent=rank(state)+(open?' +':'')
 const inc=income(state)
 el('scout').textContent=castles(state)===2?'Победа':'Земли '+castles(state)+'/2'
 if(plan.length&&!busy)plan=route(state,plan.at(-1))
 el('day').textContent='День '+state.day
 el('money').textContent=state.gold.toLocaleString('ru-RU',{notation:'compact',maximumFractionDigits:1})
 el('logs').textContent=state.wood.toLocaleString('ru-RU',{notation:'compact',maximumFractionDigits:1})
 el('incG').textContent=inc.gold&&!state.done?'+'+inc.gold:''
 el('incW').textContent=inc.wood&&!state.done?'+'+inc.wood:''
 el('progress').textContent=state.conquest?'2 / 2':[state.orb,state.defeated,ready(state)||state.done,state.done].filter(Boolean).length+' / 4'
 el('objective').textContent=objective()
 el('points').textContent=state.left+' / 12'
 el('fill').style.width=100*state.left/12+'%'
 const spot=!plan.length&&discovery(state),take=spot&&!spot.army
 const repair=canRepair(state)&&!plan.length,fight=canFight(state)&&!plan.length,visiting=(state.pos===home||localAt(state))&&!plan.length
 el('go').textContent=!plan.length&&needsCamp(state)?'Осада':fight&&siegeAt(state)?'Штурм':take?(spot.steps?'Испить':'Взять'):visiting?'Войти':fight?'В бой':repair?'Ремонт':'Идти'
 el('go').disabled=busy||state.done||(take?!!spot.steps&&state.left===12:!visiting&&!fight&&!repair&&!needsCamp(state)&&(!plan.length||!state.left))
 el('end').disabled=busy
 el('end').textContent=state.done?'Заново':'Конец хода'
 const t=plan.at(-1),desc=info(t)
 const routeText=(desc?(names.get(t)||discovery(state,t)?.name||label(t)):'Путь')+' · '+plan.length+' '+(plan.length===1?'шаг':plan.length>1&&plan.length<5?'шага':'шагов')+
 (plan.length>state.left?' · сегодня '+state.left:'')+(desc?'\n'+desc:'')
 el('msg').style.whiteSpace='pre-line'
 el('msg').textContent=note||(plan.length?routeText:arrival(state.pos)||(!state.left?'Пора завершить ход.':state.orb?'Нажмите на цель вверху и выберите место на карте.':'Командир — вверху слева. Наймите отряды в штабе и найдите шар в гнезде.'))
 draw()
}
function walk(){
 if(busy||state.done||!loaded)return
 if(!plan.length&&localAt(state))return enterCity()
 if(state.pos===home&&!plan.length)return town.open()
 const a=discovery(state)
 if(!plan.length&&a&&!a.army){
  const old=state;commit(apply(state,{type:'collect'}))
  ui(state===old?arrival(state.pos):a.name+' · '+(a.steps?'+'+(state.left-old.left)+' к запасу хода':prize(a)));return
 }
 if(!plan.length&&needsCamp(state))return siegeMenu()
 if(canFight(state)&&!plan.length)return arena.open(false)
 if(canRepair(state)&&!plan.length){commit(apply(state,{type:'repair'}));ui();show('victory');return}
 if(!plan.length||!state.left)return
 const departure=rank(state)
 busy=true;ui('Отряд в пути…')
 function advance(){
  const i=plan.shift(),old=state;commit(apply(old,{type:'step',to:i}))
  if(old===state){busy=false;plan=[];ui('Путь закрыт.');return}
  const from=hero,t0=performance.now()
  function frame(t){
   const f=Math.max(0,Math.min(1,(t-t0)/150))
   hero=[from[0]+(X(i)-from[0])*f,from[1]+(Y(i)-from[1])*f]
   if(Math.abs(hero[0]-cx)*unit>w*.32||Math.abs(hero[1]-cy)*unit>h*.26){cx+=(hero[0]-cx)*.16;cy+=(hero[1]-cy)*.16}
   draw(f)
   if(f<1)return requestAnimationFrame(frame)
   if(clash(state))plan=[]
   if(plan.length&&state.left)return advance()
   busy=false
   ui(i===chest&&!old.loot?'Найден Речной кулон, 90 золота и 3 древесины. Запас хода +'+(state.left-old.left+1)+'.':!state.left&&plan.length?'Завершите ход. Оставшийся путь отмечен красным.':arrival(i))
   if(rank(state)>departure)promote()
  }requestAnimationFrame(frame)
 }advance()
}
function show(mode){
 if(busy||!loaded)return
 const places=el('places'),actions=el('actions'),details=el('details')
 for(const node of [places,actions,details])node.replaceChildren()
 function paragraph(t){let p=document.createElement('p');p.textContent=t;details.append(p)}
 function button(t,fn,primary=false){const b=document.createElement('button');b.textContent=t;b.onclick=fn;if(primary)b.className='primary';actions.append(b)}
 el('heading').textContent=({help:'Огни за лесом',objectives:'План разведки',confirm:'Новая экспедиция',victory:'Шлюз открыт'})[mode]
 el('save').textContent=storageOK?'Автосохранение в этом браузере · V1.16':'Хранилище недоступно. Партия только до закрытия страницы.'
 el('save').textContent='Карта № '+mapNumber+' · '+el('save').textContent
 if(mode==='confirm'){
  paragraph('Текущая партия на карте № '+mapNumber+' будет заменена. Пустое поле создаст случайную карту.')
  const input=document.createElement('input')
  input.id='mapId';input.inputMode='numeric';input.placeholder='Номер карты от 1 до 999999'
  input.setAttribute('aria-label','Номер карты')
  input.style.cssText='display:block;box-sizing:border-box;width:100%;padding:12px;background:#fff0c7;color:#192f32;border-radius:10px;font-size:16px'
  details.append(input)
  const error=document.createElement('p');error.setAttribute('role','alert');details.append(error)
  function launch(n){
   if(!isMap(n)){error.textContent='Введите целое число от 1 до 999999.';return}
   makeWorld(n);terrain();dialog.close();commit(fresh(),true);plan=[];hero=[15,17];cx=15;cy=16.15;scale=1;resize();ui('Карта № '+n+' · Выберите первую цель.')
  }
  button('Отмена',()=>dialog.close(),true)
  button('Повторить № '+mapNumber,()=>launch(mapNumber))
  button('Начать',()=>{const raw=input.value.trim();launch(raw?(/^\d{1,6}$/.test(raw)?Number(raw):0):randomMap())},true)
 }else{
  if(mode==='help'){
   landscape.settings(details)
   sky.settings(details)
   paragraph('С рассветом начинается новый ход. После 3 шагов наступает день, после 8 — закат, после 11 — ночь. Припасы возвращают шаги. Время суток влияет только на освещение карты.')
   paragraph('Место боя определяет вид арены. В тренировке нажмите «Настройка», чтобы сменить арену, выключить фоновые эффекты для всех боёв или попробовать другой отряд.')
   paragraph('На мини-карте выберите Белый перевал или Янтарные пески. Защищённые здания отмечены восклицательным знаком. Победа приносит припасы один раз за поход.')
   paragraph('Три сокровищницы отмечены сиреневым на большой карте после разведки. Победите охрану и выберите артефакт или припасы. Сменить артефакт можно в меню командира.')
   paragraph('Командир получает 20 опыта за каждую из четырёх точек разведки и за победу над местным отрядом, 30 за патруль, 40 за Стража и 60 за крепость. Уровни II, III и IV открываются при 40, 80 и 160 опыта. Нажмите на портрет слева вверху, чтобы распределить очки.')
   paragraph('Для осады закончите ход у стен крепости. Если разбить патруль, можно атаковать сразу без элитной охраны. Уход от стен снимает осаду.')
   paragraph('Нажмите на мини-карту справа, чтобы выбрать направление разведки. Патрули видны в радиусе 7 клеток. Откройте «Земли», чтобы найти обе крепости. После захвата обеих нажмите «Победа» или продолжайте путь к шлюзу.')
   paragraph('Найдите медный шар в гнезде Скакуна. Займите шахту и лесопилку. Победите Стража. Для ремонта шлюза нужны 180 золота и 6 древесины.')
   paragraph('Штаб доступен из любой точки. В таверне можно нанимать отряды, в армии менять строй и резерв. Три одинаковых отряда объединятся сами.')
   paragraph('Припасы и светящиеся ключи можно использовать один раз. В руинах и у стаи награду даёт победа. Все эти места можно обойти. Выберите место на карте и нажмите «Идти». За день отряд проходит 12 клеток. Зелёные стрелки показывают путь на сегодня, красные — на следующие дни.')
   paragraph('Добыча поступает при смене дня. Сундук даёт припасы один раз. Нажмите на верхнюю панель, чтобы выбрать цель из списка.')
   paragraph('Передвигайте карту пальцем. Меняйте масштаб двумя пальцами или кнопками. Прицел возвращает к отряду.')
  }else if(mode==='victory'&&state.conquest){
   el('heading').textContent='Долина взята'
   paragraph('Обе крепости перешли под ваш контроль. Поход занял '+state.day+' дн.')
  }else if(mode==='victory'){
   paragraph('Вода ушла в боковой канал. На другом берегу из тумана проступили старые арки. За ними, высоко над лесом, снова вспыхнул белый луч.')
   paragraph('День '+state.day+' · Шагов осталось '+state.left+' из 12. Ремонт обошёлся в 180 золота и 6 древесины.')
  }else{
   paragraph(state.done?'Разведка завершена.':'Найдите шар, победите Стража и почините шлюз. Выберите место, чтобы проложить маршрут.')
   paragraph('В запасе '+state.gold+' зол. и '+state.wood+' дер. '+(state.done?'':('Завтра +'+income(state).gold+' зол. и +'+income(state).wood+' дер.')))
   for(const i of [nest,mine,mill,chest,guard,home,...[...sites.keys()].filter(i=>state.seen[i]&&discovery(state,i))]){
    if(i===chest&&state.loot)continue
    const b=document.createElement('button'),right=document.createElement('span')
    b.textContent=names.get(i)||sites.get(i).name;right.textContent=info(i).replace('Под контролем · ','✓ ').replace('Занять · ','').replace('Ремонт · ','').replace(' и до 3 шагов','')
    b.append(right)
    b.onclick=()=>{dialog.close();cx=X(i);cy=Y(i)-.45;plan=state.done?[]:route(state,i);ui(state.done?arrival(i):state.pos===i?arrival(i):plan.length?'':'Сначала посетите объект по пути.')}
    places.append(b)
   }
  }
  button('К карте',()=>dialog.close(),true)
  button('Сменить карту',()=>show('confirm'))
 }
 if(!dialog.open)dialog.showModal()
}
el('help').onclick=()=>show('help')
el('quest').onclick=el('menuBtn').onclick=()=>show('objectives')
el('go').onclick=walk
el('end').onclick=()=>{
 if(!loaded||busy)return
 if(state.done)return show('confirm')
 const inc=income(state)
 commit(apply(state,{type:'end'}))
 const sum=quantities(inc.gold,inc.wood)
 ui(!plan.length&&siegeAt(state)?arrival(state.pos):(sum?'Добыто '+sum+'. ':'')+state.dispatch)
}
el('focusHero').onclick=center
el('plus').onclick=()=>zoom(scale*1.24)
el('minus').onclick=()=>zoom(scale/1.24)
Promise.all([wildArt.decode(),beastArt.decode(),treasureArt.decode(),captains.decode(),keeps.foe.decode(),keeps.watch.decode(),badgesArt.decode(),atlas.decode(),extra.decode(),faces.decode(),scene.decode(),legends.decode(),arrivals.decode()]).then(()=>{
 document.documentElement.style.setProperty('--supplies','url('+extra.src+')')
 el('fortArt').style.backgroundImage='url('+scene.src+')'
 el('gold').style.backgroundImage=el('wood').style.backgroundImage='url('+extra.src+')'
 terrain();resize();loaded=true;el('training').disabled=false;el('keep').disabled=false;ui(!storageOK?'Автосохранение недоступно. Партия сохранится только в этой вкладке.':resumed&&!state.done?'Партия восстановлена. Нажмите на цель, чтобы выбрать маршрут.':'')
 if(state.reward!=null)openVault()
 addEventListener('resize',resize)
}).catch(err=>{el('msg').textContent='Не удалось загрузить карту. Откройте файл в браузере.';console.error(err)})


// One encounter screen for training and the campaign. No storage calls.
const arena=(()=>{
 const field=el('field'),root=el('arena'),aux=el('aux'),engage=el('engage')
 const ranks=['ourFront','ourBack','enemyFront','enemyBack']
 let leader=null
 let sandbox=false
// One transparent layer beneath the formation. Independent of combat timing and RNG.
function createWeather(){
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
 layer.id='weather';layer.setAttribute('aria-hidden','true');field.prepend(layer)
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const toggle=el('weatherSwitch'),key='fellaria.weather.v1'
 let enabled=true,frame=0,last=0,time=0,width=0,height=0,stage='',paused=false,open=false
 try{enabled=saves.getItem(key)!=='off'}catch{}
 const {sin,cos,PI}=Math,cycle=x=>x-Math.floor(x)
 const dust=Array.from({length:112},(_,i)=>({
  x:roll(i,410),y:roll(i,411),z:roll(i,412),q:roll(i,413)*2*PI,s:roll(i,414)
 }))
 // Pre-render light falloff once; the animation only draws small sprites.
 const lights={}
 for(const [id,tint,core] of [['sun','#ff9132','#fff0a8'],['mist','#62ccff','#eaffff'],['fly','#b7ff3e','#fffac4'],['dust','#ffdc89','#ffe5b8']]){
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d'),f=g.createRadialGradient(32,32,0,32,32,32)
  f.addColorStop(0,core);f.addColorStop(.21,tint+'bb');f.addColorStop(.56,tint+'45');f.addColorStop(1,tint+'00')
  g.fillStyle=f;g.fillRect(0,0,64,64);lights[id]=c
 }
 function glow(id,x,y,r,a,h=r){
  ctx.globalAlpha=Math.min(1,Math.max(0,a));ctx.drawImage(lights[id],x-r,y-h,2*r,2*h)
 }
 function dot(x,y,r,a,color){
  ctx.globalAlpha=Math.min(1,Math.max(0,a));ctx.fillStyle=color
  ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()
 }
 function paint(t){
  const w=width,h=height
  if(!w||!h)return
  ctx.clearRect(0,0,w,h)
  const scale=Math.min(w/390,h/530),snow=stage==='snow'
  // Match background-size:cover and center top positioning, including edge cropping.
  const bw=Math.max(w,h*(stage==='forest'?2/3:508/764)),bh=bw*(stage==='forest'?1.5:764/508)
  const px=u=>(w-bw)/2+u*bw
  ctx.globalCompositeOperation='lighter'
  if(snow||stage==='foe'||stage==='forest'){
   const hive=stage==='foe',edge=hive?.043:snow?.16:.208
   for(const side of [0,1]){
    const x=px(side?1-edge:edge),y=bh*(hive?.305:snow?.11:.079)
    const flicker=.8+.10*sin(t*9+side)+.08*sin(t*21+side*4)+.05*cos(t*32)
    glow('sun',x,y,bw*(hive?.14:.083)*flicker,.52*flicker)
    glow('sun',x,y-4*scale,11*scale,.8*flicker,(12+4*sin(t*13+side))*scale)
    if(hive)for(let i=0;i<14;i++){
     const p=dust[i+side*15],v=cycle(p.y+t*(.42+.39*p.z))
     dot(x+scale*((p.x-.5)*16+v*(sin(t*3+p.q)*13+(side?-1:1)*23)),y-v*80*scale,(1.45-v)*scale,1-v,'#ffac38')
    }
   }
  }
  if(snow){
   for(const p of dust){
    const z=p.z,pulse=.78+.22*sin(t*1.6+p.q),v=cycle(p.y+t*(.037+.104*z))
    const x=cycle(p.x+t*(.014+.024*z)+.022*sin(t*.93+p.q)+.021*sin(1.6*t))*(w+16)-8
    const y=v*(h+12)-6,r=(.55+1.65*z*z)*scale
    if(z>.75)glow('mist',x,y,r*3,.26)
    dot(x,y,r,pulse*(.36+.58*z),'#e7f6ff')
   }
  }else if(stage==='forest'){
   for(let i=0;i<32;i++){
    const p=dust[i],x=p.x*w+sin(.83*t+p.q)*16+sin(1.76*t+i)*5
    const y=p.y*h+cos(t*.67+i)*24+sin(1.74*t+p.q)*6
    const light=(.5+.5*sin(t*(1.45+p.s)+p.q))**2
    glow(i%4?'fly':'mist',x,y,(7+11*p.z)*scale,light*.57)
    dot(x,y,(1.05+p.z)*scale,light,'#fff09d')
   }
  }else if(stage==='sand'){
   const wind=t*.14+.055*sin(t*1.65)
   for(let i=0;i<86;i++){
    const p=dust[i],v=cycle(p.x+wind*(.67+p.z))
    const x=v*(w+100)-50,y=h*p.y+10*sin(t*1.9+p.q)+v*26
    if(i<16)glow('dust',x,y,w*(.19+.28*p.s),.08+.08*sin(t*1.65+p.q),9+21*p.z)
    else{
     ctx.fillStyle='#ffd893';ctx.globalAlpha=.18+p.z*.47
     ctx.fillRect(x,y,(1+5*p.z)*scale,(.7+p.s)*scale)
    }
   }
  }else if(stage==='foe'){
   glow('sun',w/2,bh*.105,bw*.18,.23+.09*sin(t*3))
   for(let i=0;i<48;i++){
    const p=dust[i],v=cycle(p.y+.088*t*(1+p.s))
    const x=w*p.x+12*sin(t*1.3+p.q)+v*12,y=h*(1-v),a=sin(v*PI)*(.68+.31*sin(p.q+4*t))
    glow('sun',x,y,scale*(4+p.z*6),a*.5)
    dot(x,y,scale*(.72+p.z),a,'#ff8b27')
   }
  }else if(stage==='watch'){
   for(const side of [0,1]){
    const x=px(side?.951:.049)
    glow('mist',x,bh*.201,bw*.09,.45+.23*sin(t*2.3+side))
    glow('mist',x,bh*.516,bw*.075,.4+.22*cos(t*2.1+side))
    for(let i=0;i<28;i++){
     const p=dust[side*30+i],v=cycle(p.y+t*(.81+p.z*.35))
     ctx.globalAlpha=sin(PI*v)*.43;ctx.fillStyle='#9deaff'
     ctx.fillRect(x+(p.x-.5)*bw*.046,bh*(.296+v*v*.137),1.4*scale,(4+v*11)*scale)
    }
   }
   for(let i=0;i<35;i++){
    const p=dust[i],v=cycle(p.y+t*(.075+.06*p.z)),x=w*p.x+13*cos(p.q+t),y=h*(1-v)
    const a=sin(v*PI)*(.45+.42*cos(t*2+p.q))
    glow('mist',x,y,(7+6*p.s)*scale,a*.45);dot(x,y,1.35*scale,a,'#a1efff')
   }
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 }
 function resize(){
  if(!open||layer.hidden)return
  const w=field.clientWidth,h=field.clientHeight,d=Math.min(devicePixelRatio,1.5)
  if(!w||!h)return
  width=w;height=h;layer.width=Math.round(w*d);layer.height=Math.round(h*d)
  ctx.setTransform(layer.width/w,0,0,layer.height/h,0,0);paint(time)
 }
 function tick(now){
  if(!last||now-last>=32){
   time+=last?Math.min(.09,(now-last)*.001):0;last=now;paint(time)
  }
  frame=requestAnimationFrame(tick)
 }
 function sync(){
  cancelAnimationFrame(frame);frame=0;last=0
  layer.hidden=!open||!enabled||reducedMotion.matches
  toggle.disabled=reducedMotion.matches
  toggle.setAttribute('aria-pressed',String(enabled&&!reducedMotion.matches))
  toggle.textContent=reducedMotion.matches?'Движение отключено в системе':enabled?'Эффекты арены включены':'Эффекты арены выключены'
  if(layer.hidden||document.hidden||paused)return
  resize();frame=requestAnimationFrame(tick)
 }
 toggle.onclick=()=>{
  enabled=!enabled
  try{saves.setItem(key,enabled?'on':'off')}catch{}
  sync()
 }
 new ResizeObserver(resize).observe(field)
 document.addEventListener('visibilitychange',sync)
 reducedMotion.addEventListener('change',sync)
 sync()
 return {
  start(id){if(stage!==id)time=0;stage=id;open=true;paused=false;sync()},
  pause(value){paused=value;sync()},
  stop(){open=false;sync()}
 }
}
const weather=createWeather()

const stageNames={forest:'Лес',snow:'Перевал',sand:'Пески',foe:'Рой',watch:'Стража'}
const stageLabels={forest:'Лесная поляна',snow:'Белый перевал',sand:'Янтарные пески',foe:'Крепость Роя',watch:'Речной замок'}
let practiceStage=null
function placeBattle(){
 const id=practice?(practiceStage||battleGround(state,true)):battleGround(state,false)
 root.dataset.stage=id
 weather.start(id)
 field.setAttribute('aria-label',stageLabels[id])
 if(practice)el('mode').textContent='Тренировка · '+stageNames[id]
}
function stageOptions(){
 const group=el('stageOptions')
 group.replaceChildren()
 for(const id of Object.keys(stageNames)){
  const b=document.createElement('button')
  b.dataset.stage=id
  b.setAttribute('aria-pressed',String(root.dataset.stage===id))
  b.setAttribute('aria-label',stageLabels[id])
  b.innerHTML='<i></i>'+stageNames[id]
  b.onclick=()=>{
   if(!practice||phase!=='setup')return
   practiceStage=id
   placeBattle()
   el('presets').close()
   message(stageLabels[id],'Арена тренировки изменена. Составы отрядов и магия сохранены.')
  }
  group.append(b)
 }
}

const exercises=[
 {title:'Мой строй',tip:'Вернуться к своей армии и магии похода.'},
 {title:'Живые доспехи',line:[16,14,10,4,2,null,null],tip:'Златокрылка лечит Мохолапа слева. Каждое из первых двух лечений даёт ему +2 к атаке.'},
 {title:'Метка охотника',line:[17,18,5,2,6,null,null],tip:'Цапля метит цель. Саблезуб добивает её и атакует снова. Поменяйте их местами для сравнения.'},
 {title:'Эхо пепла',line:[11,19,16,15,1,null,null],tip:'Поставьте Феникса рядом с Зеркалом. Оно повторит взрыв, а Ворон ударит самого слабого врага.'}
]
function showExercises(){
 if(!practice||phase!=='setup')return
 const panel=el('presets'),list=el('exerciseList')
 stageOptions()
 list.replaceChildren()
 exercises.forEach((ex,i)=>{
  const btn=document.createElement('button')
  btn.dataset.preset=i
  const row=document.createElement('div')
  row.className='samples'
  row.innerHTML='<strong>'+ex.title+'</strong>'
  for(const k of (ex.line||state.line).filter(isSoldier)){
   const pic=document.createElement('i')
   paintFace(pic,kindOf(k));row.append(pic)
  }
  const desc=document.createElement('span');desc.textContent=ex.tip
  btn.append(row,desc)
  btn.onclick=()=>{
   panel.close();line=(ex.line||state.line).slice()
   kit=i?{item:2,spell:3,skills:[]}:state.kit
   sandbox=!!i;setup()
   message(ex.title,ex.tip)
  }
  list.append(btn)
 })
 panel.showModal();panel.scrollTop=0
}
el('tryBuild').onclick=showExercises
el('exitPresets').onclick=()=>el('presets').close()
 let siege,sideSite,enemy,kit,practice=true,phase='closed',line=[],army=[],tokens=[],selection=-1,drag=null
 let run=0,result,speed=1,sound=false,ac,learned=false
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');let reduced=reducedMotion.matches;reducedMotion.addEventListener('change',()=>{reduced=reducedMotion.matches})
 function message(title,body){
  el('summary').textContent=title;el('hint').textContent=body
 }
 // Short, locally rendered sound effects. No audio files or network requests.
 const audioKey='fellaria.battleSound.v1'
 const bank=new Map(),voices=new Set()
 try{sound=saves.getItem(audioKey)==='on'}catch{}
 function soundIcon(){
  const b=el('audioBtn')
  b.setAttribute('aria-pressed',String(sound))
  b.setAttribute('aria-label','Звук боя')
  b.title=sound?'Выключить звук боя':'Включить звук боя'
  b.textContent=sound?'Вкл':'Выкл'
 }
 function hush(){
  for(const v of voices){v.stop();v.disconnect()}
  voices.clear()
 }
 function silent(){sound=false;hush();soundIcon()}
 function unlock(){
  if(!sound)return
  try{
   ac??=new AudioContext({latencyHint:'interactive'})
   if(ac.state!=='running')ac.resume().catch(silent)
  }catch{silent()}
 }
 function sample(name){
  if(bank.has(name))return bank.get(name)
  const rate=24000,data=new Float32Array(rate*1.5)
  let end=0,seed=913
  // Exponential pitch envelope or filtered noise, with separate attack and decay.
  function layer(start,time,lo,hi,gain,attack=.003,noise=false){
   const off=Math.round(start*rate),count=Math.floor(time*rate)
   end=Math.max(end,off+count)
   let phase=0,f=lo,slow=0,fast=0
   const ratio=Math.pow(hi/lo,1/count),a=1-Math.exp(-6.283*lo/rate),b=1-Math.exp(-6.283*hi/rate)
   for(let i=0;i<count;i++){
    let x
    if(noise){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0
     const white=seed/2147483648-1
     slow+=a*(white-slow);fast+=b*(white-fast);x=(fast-slow)*2.1
    }else{phase+=6.283*f/rate;f*=ratio;x=Math.sin(phase)}
    const t=i/rate,env=t<attack?t/attack:Math.pow((time-t)/(time-attack),3)
    data[off+i]+=gain*env*x
   }
  }
  const air=(s,d,l,h,v,a)=>layer(s,d,l,h,v,a,true)
  const thud=(s=0,g=.32)=>{layer(s,.26,164,39,g);air(s,.17,80,1450,g*.84)}
  function glass(s,f,g){
   layer(s,.46,f,f*.98,g)
   layer(s,.28,f*1.57,f*1.55,g*.48)
   air(s,.056,2300,8900,g)
  }
  switch(name){
   case 'swing':air(0,.21,390,3200,.145,.132);break
   case 'claws':for(let i=0;i<3;i++)air(.034*i,.13,870+i*460,7200,.19);thud();break
   case 'steel':thud();glass(0,1084,.13);layer(.01,.22,2430,2150,.057);break
   case 'crush':thud(0,.4);thud(.056,.19);air(0,.34,55,590,.34);break
   case 'arrow':air(0,.16,1800,7300,.19);layer(0,.13,520,137,.17);thud(.012,.18);break
   case 'beam':layer(0,.21,1220,107,.16);layer(.008,.19,970,84,.11);air(0,.18,730,4700,.12);break
   case 'water':air(0,.34,280,4100,.19,.04);for(let i=0;i<5;i++)layer(i*.029,.1,330+i*87,820+i*98,.108);break
   case 'roots':for(let i=0;i<7;i++){air(i*.046,.2,420+i*140,5400,.1,.028);layer(i*.046,.094,155+i*42,77,.118)}break
   case 'sun':air(0,.46,760,5200,.115,.19);glass(.17,1210,.093);glass(.215,1815,.06);break
   case 'ice':for(let i=0;i<6;i++)glass(i*.044,1250+(i*757%1670),.067);air(0,.48,2050,7900,.092,.1);break
   case 'ash':thud();air(0,.74,95,1950,.38,.048);for(let i=1;i<8;i++)air(i*.061,.065,1200,6900,.102);break
   case 'echo':for(let i=0;i<3;i++){glass(i*.115,873,.118/(i+1));layer(i*.115,.38,385,760,.092/(i+1),.042)}break
   case 'raven':for(let i=0;i<2;i++){const s=i*.158;air(s,.24,680,2340,.19,.021);for(let j=1;j<5;j++)layer(s,.19,435*j,239*j,.105/j,.015)}break
   case 'heal':layer(0,.39,419,885,.12,.052);glass(.09,1309,.058);break
   case 'mark':glass(0,1527,.077);layer(.015,.13,711,1080,.068);break
   case 'rage':air(0,.35,90,960,.24,.033);layer(0,.29,110,253,.22,.02);break
   case 'break':air(0,.24,230,5760,.21);for(let i=0;i<5;i++)glass(i*.031,690+(i*577%1330),.065);break
   case 'win':thud(0,.23);air(.015,.85,520,6000,.12,.11);for(const f of [436,658,877,1316])layer(.08,1.22,f,f,.072,.037);glass(.19,1754,.066);break
   case 'loss':air(0,.72,80,890,.28);layer(0,.83,185,49,.26,.03);break
  }
  const buffer=ac.createBuffer(1,end,rate)
  buffer.copyToChannel(data.subarray(0,end),0)
  bank.set(name,buffer)
  return buffer
 }
 function impact(name){
  if(!sound||!ac||phase==='paused'||document.hidden)return
  try{
   const v=ac.createBufferSource()
   v.buffer=sample(name)
   v.playbackRate.value=phase==='play'&&speed===2?1.16:1
   v.connect(ac.destination)
   v.onended=()=>{voices.delete(v);v.disconnect()}
   v.start();voices.add(v)
  }catch{silent()}
 }
 function casualties(changes){
  if(changes.some(c=>!c.hp))impact('break')
 }
 function strikeSound(u,v){
  if(u.ranged)return ({6:'water',8:'beam',11:'ash',19:'echo'})[u.kind]||'arrow'
  if([1,18].includes(u.kind))return 'claws'
  return [7,10,20,21].includes(v.kind)?'steel':'crush'
 }
 el('audioBtn').onclick=()=>{
  sound=!sound
  if(sound){unlock();impact('mark')}else hush()
  try{saves.setItem(audioKey,sound?'on':'off')}catch{}
  soundIcon()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()})
 soundIcon()
 el('speed').onclick=()=>{speed=speed===1?2:1;el('speed').textContent='×'+speed}
 function change(a,b){
  if(a===b||phase!=='setup'||line[a]===line[b])return
  const temp=line[a];line[a]=line[b];line[b]=temp
  if(!practice)commit(apply(state,{type:'formation',line}))
  render();examine(line[b]===null?a:b)
  selection=-1;mark();formationLabel()
 }
 function mark(){
  tokens.forEach((t,i)=>t.classList.toggle('mark',i===selection))
 }
 function examine(i){
  const u=army[i]
  if(u.empty)return message('Свободное место','Поставьте сюда отряд или наймите нового в штабе.')
  message((u.side?'':bondOf(u.kind).name+' · ')+u.name+' · '+u.atk+' / '+u.hp,u.skill)
 }
 function pick(i){
  if(phase!=='setup')return
  if(i>=7){selection=-1;mark();formationLabel();examine(i);return}
  if(selection>=0&&selection!==i)return change(selection,i)
  selection=selection===i?-1:i
  mark();examine(i)
  if(selection<0)formationLabel();else el('phase').textContent='Выберите замену'
 }
 function stopDrag(){
  if(drag){drag.ghost?.remove();drag=null}
 }
 field.onpointerdown=e=>{
  const t=e.target.closest('.token')
  if(!t||phase!=='setup'||drag||e.button!==0)return
  const id=Number(t.dataset.unit)
  drag={id,p:e.pointerId,x:e.clientX,y:e.clientY,t}
  field.setPointerCapture(e.pointerId)
 }
 field.onpointermove=e=>{
  if(!drag||drag.id>=7||drag.p!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.ghost&&Math.hypot(dx,dy)>7){
   const g=drag.t.cloneNode(true);g.classList.add('ghost');g.removeAttribute('data-unit');g.tabIndex=-1;g.setAttribute('aria-hidden','true')
   const a=drag.t.getBoundingClientRect(),b=field.getBoundingClientRect()
   g.style.left=(a.left-b.left)+'px';g.style.top=(a.top-b.top)+'px'
   field.append(g);drag.ghost=g
  }
  if(drag.ghost)drag.ghost.style.transform='translate('+dx+'px,'+dy+'px)'
 }
 field.onpointercancel=stopDrag
 field.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.p)return
  const d=drag;stopDrag()
  if(!d.ghost)return pick(d.id)
  const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('.token')
  if(t&&Number(t.dataset.unit)<7)change(d.id,Number(t.dataset.unit))
 }
 function render(){
  el('tryBuild').hidden=phase!=='setup'||!practice
  el('tactics').hidden=phase!=='setup'
  book.icon(el('tactics'),kit.spell)
  selection=-1;army=formation(line,kit,enemy,sandbox?null:campaignDrill(state),sandbox?0:arcana(state),leader)
  for(const id of ranks)el(id).replaceChildren()
  tokens=army.map(u=>{
   const t=document.createElement('button');t.className='token'+(u.side?' foe':'')
   t.dataset.unit=u.id
   if(u.empty){
    t.classList.add('empty');t.textContent='+';t.setAttribute('aria-label','Свободное место '+(u.slot+1))
    t.onclick=e=>{if(e.detail===0)pick(u.id)}
    el(ranks[Number(!u.front)]).append(t);return t
   }
   t.setAttribute('aria-label',u.name+' · атака '+u.atk+' · здоровье '+u.hp)
   t.innerHTML='<span class="portrait"></span><b class="atk">'+u.atk+'</b><b class="hp">'+u.hp+'</b>'
   if(u.atk>roster[u.kind][1])t.querySelector('.atk').classList.add('buff')
   if(u.max>roster[u.kind][2]*(u.star?2:1))t.querySelector('.hp').classList.add('extra')
   const pic=t.firstElementChild
   if(u.kind===9){pic.style.backgroundImage='url('+atlas.src+')';pic.classList.add('boss')}
   else paintFace(pic,u.kind)
   if(u.star)t.classList.add('golden')
   t.onclick=e=>{if(e.detail===0)pick(u.id)}
   el(ranks[2*u.side+Number(!u.front)]).append(t)
   return t
  })
  formationLabel()
 }
 function formationLabel(){
  const badges=bondState(line).filter(g=>g.bonus).map(g=>g.name+' +'+g.bonus)
  el('phase').classList.toggle('effects',!!badges.length)
  el('phase').textContent=badges.join(' · ')||'Расстановка'
 }
 function setup(){
  clear();phase='setup';learned=false;render()
  aux.textContent='Правила';engage.textContent='Начать бой'
  el('mode').textContent=practice?'Тренировка':sideSite?.relic?'Сокровищница':sideSite?prize(sideSite):enemy?(siege?'Штурм':'Перехват'):'У шлюза'
  placeBattle()
  const chief=el('chief')
  chief.hidden=!leader
  if(leader){
   const m=commanders[leader]
   chief.className=leader;chief.style.setProperty('background-size','200% 100%','important');chief.style.setProperty('background-position',leader==='watch'?'right center':'left center','important')
   chief.style.backgroundImage='url('+captains.src+')'
   chief.setAttribute('aria-label',m.title+' · '+m.skill)
   chief.onclick=()=>message(m.skill,m.effect)
   return chief.onclick()
  }
  if(sideSite?.type==='hall'){
   const u=stats(sideSite.army[0])
   return message(u.name,u.skill)
  }
  if(sideSite?.relic)return message(quality[sideSite.relic]+' · '+gifts[sideSite.relic][0],gifts[sideSite.relic][1])
  message('В строю '+line.filter(isSoldier).length+' из 7',practice?'В «Настройке» можно выбрать арену и учебный отряд.':'Значок слева меняет магию. Чтобы поменять бойцов местами, нажмите на два портрета.')
 }
 function open(demo){
  if(!loaded||busy||!demo&&!canFight(state)||phase!=='closed')return
  sideSite=!demo&&discovery(state)?.army?discovery(state):null
  siege=!demo&&clash(state)&&state.pos===base(ownerAt(state,state.pos))
  enemy=sideSite?sideSite.army:!demo&&clash(state)?defense(state):null
  leader=!demo&&!sideSite?patrolLeader(state):null
  root.querySelector('h1').textContent=leader?commanders[leader].title:sideSite?sideSite.name:enemy?titles[ownerAt(state,state.pos)]:'Страж шлюза'
  sandbox=false;kit=state.kit;practice=demo;line=state.line.slice()
  root.hidden=false
  for(const n of document.querySelectorAll('main > :not(#arena):not(#presets):not(#codex)'))n.inert=true
  setup()
 }
 function clear(){
  hush();run++;stopDrag()
  for(const anim of field.getAnimations({subtree:true}))anim.cancel()
  field.querySelectorAll('.effect').forEach(n=>n.remove())
 }
 function close(){
  clear();phase='closed';weather.stop();root.hidden=true
  for(const n of document.querySelectorAll('main > :not(#arena):not(#presets):not(#codex)'))n.inert=false
  if(!practice){plan=[];center()}
  ui();if(state.reward!=null)openVault()
 }
 el('backMap').onclick=close
 document.addEventListener('keydown',e=>{if(!el('codex').open&&!el('presets').open&&e.key==='Escape'&&phase!=='closed')close()})
 function pt(t){
  const a=t.getBoundingClientRect(),b=field.getBoundingClientRect()
  return {x:a.left+a.width/2-b.left,y:a.top+a.height/2-b.top,r:a.width/2}
 }
 function effect(p,width,color,css={}){
  const z=document.createElement('div');z.className='effect'
  Object.assign(z.style,{width:width+'px',height:width+'px',left:p.x-width/2+'px',top:p.y-width/2+'px',background:color},css)
  field.append(z);return z
 }
 function anim(n,frames,ms,remove=false,delay=0){
  const a=n.animate(frames,{duration:ms,delay,easing:'linear',fill:remove?'both':'none'})
  if(remove)a.onfinish=()=>n.remove()
  return a
 }
 function burst(p,color,ms){
  const z=effect(p,p.r*1.8,'transparent',{border:'3px solid '+color,boxShadow:'0 0 15px '+color})
  anim(z,[{transform:'scale(.45)',opacity:1},{transform:'scale(1.42)',opacity:0}],ms,true)
  if(reduced)return
  for(let j=0;j<11;j++){
   const ang=j*2.4,d=p.r*(1+(j%4)*.28),x=Math.cos(ang)*d,y=Math.sin(ang)*d
   const spark=effect(p,3+j%3,j%2?color:'#fff9da',{boxShadow:'0 0 6px '+color})
   anim(spark,[{transform:'translate(0,0) scale(1.5)'},{transform:'translate('+x+'px,'+y+'px) scale(.1)',opacity:0}],ms*(1+j%3*.18),true)
  }
 }
 const shift=(x,y,s=1)=>'translate('+x+'px,'+y+'px) scale('+s+')'
 function number(p,change,ms){
  const text=effect({x:p.x,y:p.y-4},0,'transparent',{color:change.delta>0?'#a0ff99':'#fff0c9'})
  text.classList.add('pop')
  text.textContent=(change.delta>0?'+':'−')+Math.abs(change.delta)
  anim(text,[{transform:'translate(-50%,-40%) scale(.6)',opacity:0},{transform:'translate(-50%,-85%) scale(1.25)',opacity:1,offset:.16},{transform:'translate(-50%,-125%)',opacity:1,offset:.65},{transform:'translate(-50%,-175%)',opacity:0}],ms,true)
 }
 function updateHP(c){
  if(army[c.id].empty)return
  const t=tokens[c.id]
  t.querySelector('.hp').textContent=c.hp
  t.setAttribute('aria-label',army[c.id].name+' · здоровье '+c.hp)
  if(!c.hp)t.classList.add('down')
 }
 // Every visual uses the same pauseable clock as the combat log.
 function delay(ms){
  const id=run
  return new Promise(done=>{
   let last=performance.now()
   function tick(now){
    if(id!==run)return done()
    if(phase!=='paused')ms-=Math.max(0,now-last)
    last=now
    if(ms<=0&&phase!=='paused')done()
    else requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
  })
 }
 function missile(p,q,kind,color,ms){
  if(reduced)return
  const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1
  const beam=kind===8,fire=kind===11,ice=[17,19,2].includes(kind),wave=kind===6
  const bend=beam?0:Math.min(48,L*.2)*(p.x>field.clientWidth/2?1:-1)
  const angle=Math.atan2(dy,dx)
  if(beam){
   const ray=effect(p,0,'#ffeefe',{width:L+'px',height:'3px',transformOrigin:'left',boxShadow:'0 0 9px 3px '+color})
   const rot='rotate('+angle+'rad) '
   anim(ray,[{transform:rot+'scaleX(0)'},{transform:rot+'scaleX(1)',offset:.84},{transform:rot,opacity:0}],ms,true)
   return
  }
  const count=fire?13:wave?10:7
  for(let i=0;i<count;i++){
   const width=i?Math.max(3,11-i*.6):ice?29:fire?22:15
   const tail=effect(p,width,i?color:'radial-gradient(white 18%, '+color+' 66%, transparent)',{
    boxShadow:'0 0 9px 2px '+color, mixBlendMode:'screen'})
   if(!i&&ice)Object.assign(tail.style,{clipPath:'polygon(0 28%,82% 36%,70% 20%,100% 50%,70% 80%,82% 64%,0 72%,30% 50%)',background:'linear-gradient(90deg,'+color+',white)'})
   const frames=[]
   for(let j=0;j<=14;j++){
    const t=j/14,s=Math.sin(Math.PI*t),arc=s*(bend+(wave?14*Math.sin(t*7+i):fire?Math.sin(i*7)*11:0))
    frames.push({transform:shift(dx*t-dy/L*arc,dy*t+dx/L*arc,i?.95-i*.04:1)+' rotate('+(angle+Math.atan(Math.PI*bend*Math.cos(Math.PI*t)/L))+'rad)',opacity:(i?1-i/count:1)*Math.min(1,6*t,10*(1-t))})
   }
   anim(tail,frames,ms,true,i*ms*.023)
  }
 }
 function cuts(p,color,claws,ms){
  if(reduced)return
  for(let i=0;i<(claws?3:1);i++){
   const x=p.x+(claws?i-1:0)*9
   const cut=effect({x,y:p.y},0,'linear-gradient(90deg,transparent,'+color+',white,'+color+',transparent)',{width:p.r*2.6+'px',height:'4px',boxShadow:'0 0 9px '+color})
   const rot='rotate('+(claws?-51:35)+'deg) '
   anim(cut,[{transform:rot+'translateX(-95%) scaleX(.1)',opacity:0},{transform:rot+'translateX(-50%)',opacity:1,offset:.37},{transform:rot+'translateX(0) scaleX(.2)',opacity:0}],ms,true,i*ms*.12)
  }
 }
 function scatter(p,style,ms){
  if(reduced)return
  const leaf=style==='leaf',ember=style==='fire'
  const colors=leaf?['#4ed589','#bcff88','#ffe090']:ember?['#ff6025','#ffc044','#fff9c1']:['#dd9851','#faf1bc','#7cb4c2']
  for(let i=0;i<14;i++){
   const a=i*2.4,x=Math.cos(a)*p.r,y=Math.sin(a)*p.r
   const bit=effect(p,5+i%5,colors[i%3],{borderRadius:leaf?'90% 0':ember?'50%':'1px',boxShadow:'0 0 5px '+colors[i%3]})
   const frame=(r,h,s,turn)=>shift(r*x,r*y+h,s)+' rotate('+turn+'deg)'
   anim(bit,[{transform:frame(.55,0,.1,0)},{transform:frame(1,0,1,i*34),offset:.38},{transform:frame(1.38,ember?-44:leaf?-26:25,0,i*87),opacity:0}],ms,true)
  }
 }
 function fall(c,ms){
  if(c.hp||reduced)return
  const t=tokens[c.id],k=army[c.id].kind
  const p=pt(t),skin=getComputedStyle(t).backgroundImage
  const style=[11,1,18].includes(k)?'fire':[0,4,16,14,13].includes(k)?'leaf':'metal'
  scatter(p,style,ms*1.25)
  // Cut the painted portrait and rim into adjoining radial pieces.
  const point=i=>{
   const angle=i*Math.PI/4+.31
   return (50+62*Math.cos(angle))+'% '+(50+62*Math.sin(angle))+'%'
  }
  for(let i=0;i<8;i++){
   const shard=effect(p,2*p.r,skin,{padding:'3px',clipPath:'polygon(47% 53%,'+point(i)+','+point(i+1)+')',zIndex:23})
   shard.append(t.firstElementChild.cloneNode(false))
   const angle=(i+.5)*Math.PI/4+.31,d=p.r*(.52+.17*(i%3))
   const pose=f=>shift(Math.cos(angle)*d*f,Math.sin(angle)*d*f+p.r*.72*f*f,1-.42*f*f)+' rotate('+((i%2?1:-1)*58*f)+'deg)'
   anim(shard,[{transform:pose(0),filter:'brightness(1.85)'},{transform:pose(.47),offset:.4,filter:'brightness(1)',opacity:.95},{transform:pose(1),opacity:0}],ms,true)
  }
 }
 // All sigils share the arena's animation clock, including pause and skip.
 function sigil(p,type,ms){
  if(reduced)return
  const palette={vine:'#77ff93',sun:'#ffca44',ice:'#75eaff',mark:'#59fffb',rage:'#ff822e',mirror:'#d3a4ff',ash:'#ff6824',raven:'#cb96ff'}
  const color=palette[type],r=p.r
  const n={vine:10,sun:9,ice:6,mark:4,rage:3,mirror:4,ash:10,raven:3}[type]
  const ring=effect(p,r*2.28,'transparent',{border:'2px solid '+color,boxShadow:'0 0 8px '+color+',inset 0 0 6px '+color})
  const lock=type==='mark'||type==='ice'
  anim(ring,[{opacity:0,transform:lock?'scale(1.55)':'scale(.62)'},{opacity:.96,transform:'scale(1)',offset:.42},{opacity:0,transform:lock?'scale(.77)':'scale(1.32)'}],ms,true)
  for(let i=0;i<n;i++){
   let angle=i*360/n,dist=r*1.08,start=.35,end=1.36,spin=0
   const css={borderRadius:'0',filter:'drop-shadow(0 0 3px '+color+')'}
   const size=r*.74
   switch(type){
    case 'vine':
     css.borderRadius='95% 0';angle=i*36;spin=55;start=.88;end=1.12;break
    case 'sun':case 'ice':case 'mirror':
     css.clipPath='polygon(50% 0,74% 69%,50% 100%,26% 69%)'
     if(type==='mirror'){angle+=45;spin=90}
     if(type==='ice'){start=1.65;end=.84}
     break
    case 'mark':
     css.clipPath='polygon(0 0,50% 38%,100% 0,100% 31%,50% 80%,0 31%)'
     start=1.85;end=.94;break
    case 'rage':
     angle=0;dist=r*(.6+i*.38);start=.45;end=1.45
     css.clipPath='polygon(0 60%,50% 15%,100% 60%,100% 91%,50% 48%,0 91%)';break
    case 'ash':case 'raven':
     css.clipPath='polygon(9% 0,80% 35%,95% 67%,62% 51%,92% 77%,50% 100%,32% 71%,44% 68%,21% 53%)'
     spin=type==='ash'?38:105;break
   }
   const z=effect(p,size,'linear-gradient(135deg,white,'+color+' 52%,transparent)',css)
   const frame=(d,s,a)=>'rotate('+(angle+spin*a)+'deg) translateY('+(-dist*d)+'px) scale('+s+')'
   const lag=type==='vine'?i*.032:0
   anim(z,[{transform:frame(start,.35,-1),opacity:0},{transform:frame(1,type==='vine'?.64:1,0),opacity:1,offset:.43},{transform:frame(end,.45,1),opacity:0}],ms*(1-lag),true,ms*lag)
  }
 }
 function castSpell(){
  const k=kit.spell
  let sounded=false
  for(const u of army){
   if(!u.hp||!(k===3&&!u.side&&u.front||k===4&&!u.side&&!u.front||k===5&&u.side&&u.kind===8))continue
   if(!sounded){impact(['roots','sun','ice'][k-3]);sounded=true}
   const p=pt(tokens[u.id])
   if(reduced){burst(p,['#79ff98','#ffd878','#73ccff'][k-3],410/speed);continue}
   sigil(p,['vine','sun','ice'][k-3],610/speed)
   if(k===4)missile({x:p.x-28,y:p.y-90},p,2,'#ffcf46',245/speed)
  }
 }
 function dispatchMagic(e,source,green,tint,span){
  const kind=army[e.from].kind
  sigil(source,kind===19?'mirror':kind===15?'raven':green?'vine':'ash',span*.72)
  for(const c of e.changes){
   const dest=pt(tokens[c.id])
   if(reduced)continue
   if(kind===15){
    const angle=Math.atan2(dest.y-source.y,dest.x-source.x)
    for(let i=0;i<3;i++){
     const wave=effect(source,40,'transparent',{borderRight:'4px solid '+tint,boxShadow:'5px 0 7px -3px '+tint})
     const pose=(t,s)=>shift((dest.x-source.x)*t,(dest.y-source.y)*t,s)+' rotate('+angle+'rad)'
     anim(wave,[{transform:pose(0,.45),opacity:0},{transform:pose(.4,1),opacity:1,offset:.4},{transform:pose(.92,1.3),opacity:0}],span*.30,true,i*span*.045)
    }
   }else if(green){
    const d=Math.hypot(dest.x-source.x,dest.y-source.y)
    const vine=effect(source,0,'linear-gradient(0deg,#2c853b,#cbff94,#46bd66)',{height:'5px',width:d+'px',transformOrigin:'left center',boxShadow:'0 0 6px #6aff93'})
    const rot='rotate('+Math.atan2(dest.y-source.y,dest.x-source.x)+'rad) '
    anim(vine,[{transform:rot+'scaleX(0)'},{transform:rot+'scaleX(1)',offset:.7},{transform:rot+'scaleX(1)',opacity:0}],span*.46,true)
   }else missile(source,dest,11,tint,span*.32)
  }
 }
 async function playEvent(e,session){
  if(e.trigger){
   const green=e.changes[0].delta>0,tint=green?'#8bff9f':army[e.from].kind===15?'#cb96ff':'#ff8247',span=(reduced?480:850)/speed
   el('phase').textContent='Раунд '+e.round
   message(e.trigger,e.note||(green?'Союзники получают по 2 здоровья.':'Все враги получают по 3 урона.'))
   impact(army[e.from].kind===19?'echo':army[e.from].kind===15?'raven':green?'roots':'ash')
   const source=pt(tokens[e.from])
   burst(source,tint,span*.48)
   dispatchMagic(e,source,green,tint,span)
   await delay(span*.32);if(session!==run)return
   casualties(e.changes)
   for(const c of e.changes){
    const point=pt(tokens[c.id])
    burst(point,tint,span*.45);number(point,c,span*.65);fall(c,span*.48);updateHP(c)
   }
   await delay(span*.68);return
  }

  const u=army[e.from],v=army[e.to],a=tokens[e.from],b=tokens[e.to],p=pt(a),q=pt(b)
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1
  const reach=Math.max(0,1-(p.r+q.r-3)/len),tx=dx*reach,ty=dy*reach
  const duration=(reduced?470:740)/speed,hit=duration*.38
  const tint=['#9fea79','#ffb755','#ffcc74','#b0edff','#eba3ff','#65cbff','#56fff5','#ffa53d','#d395ff','#ffad4f','#ffc765','#ff6429','#ac95ff','#8bffb4','#e7fa6b','#ff974d','#89ca67','#8dffff','#ffc850','#c798ff','#93eaff','#ffae45'][u.kind]
  el('phase').textContent='Раунд '+e.round
  message(u.name+'  ·  '+v.name,e.hit?'Повторная атака':u.ranged?'Выстрел без ответного урона':'Удар и ответный урон')
  const nx=dx/len,ny=dy/len
  const contact=u.ranged?q:{x:q.x-nx*(q.r-2),y:q.y-ny*(q.r-2),r:q.r*.72}
  if(!u.ranged)impact('swing')
  let lunge
  a.style.zIndex=14
  if(!reduced){
   if(u.ranged){
    anim(a,[{transform:'scale(1)'},{transform:'scale(1.1)',filter:'brightness(1.6)'},{transform:'scale(1)'}],hit)
    missile(p,q,u.kind,tint,hit)
   }else{
    const bend=Math.min(17,len*reach*.12)*(p.x<field.clientWidth/2?-1:1)*Math.sign(-dy||1)
    const path=(f,h,s)=>shift(tx*f-ny*h,ty*f+nx*h,s)
    lunge=a.animate([
     {transform:shift(0,0)},
     {transform:shift(-nx*10,-ny*10,1.07),offset:.29,filter:'brightness(1.22)',easing:'cubic-bezier(.45,0,.8,.55)'},
     {transform:path(.42,bend,1.11),offset:.76},
     {transform:path(1,0,1.025)}
    ],{duration:hit,fill:'forwards'})
   }
  }
  if(lunge){
   await lunge.finished.catch(()=>{})
   if(phase==='paused')await delay(0)
  }else await delay(hit)
  if(session!==run)return
  if(lunge)lunge.cancel()
  impact(strikeSound(u,v))
  if(e.marked||e.focus)impact('mark')
  if(e.fury)impact('rage')
  if(lunge){
   const touch=shift(tx,ty,1.025)
   anim(a,[{transform:touch},{transform:touch,offset:.16,easing:'cubic-bezier(.17,.62,.3,1)'},{transform:shift(-nx*5,-ny*5,.98),offset:.83},{transform:shift(0,0)}],duration*.36)
  }
  burst(contact,tint,duration*.35)
  if(!u.ranged)cuts(q,tint,[1,18].includes(u.kind),duration*.32)
  if(e.marked)sigil(q,'mark',duration*.55)
  if(e.focus)cuts(q,'#75fbff',true,duration*.38)
  const parts=[]
  for(const c of e.changes){
   const t=tokens[c.id],target=t===a?p:pt(t),good=c.delta>0
   t.querySelector('.hp').textContent=c.hp
   if(good){if(t!==a)missile(pt(a),target,6,'#87ffab',duration*.19);impact('heal');burst(target,'#79ff98',duration*.35);scatter(target,'leaf',duration*.55)}
   else if(t!==a&&t!==b)burst(target,tint,duration*.32)
   if(t!==a&&!reduced){
    const force=good?0:Math.min(q.r*.45,(u.ranged?5:8)+Math.abs(c.delta)*.65)
    const push=(f,s)=>shift(nx*force*f,ny*force*f,s)
    anim(t,[{transform:push(0,1),filter:'brightness(2.15)',easing:'ease-out'},{transform:push(1,good?1.09:.93),offset:.27,filter:'brightness(1.25)'},{transform:push(-.22,1.025),offset:.72},{transform:push(0,1),filter:'brightness(1)'}],duration*.31)
   }
   number(target,c,duration*.57)
   parts.push(army[c.id].name+' '+(good?'+':'−')+Math.abs(c.delta))
  }
  b.classList.toggle('marked',e.marked)
  if(e.focus)parts.unshift('Метка +3')
  if(e.marked)parts.unshift('Метка цапли')
  if(e.fury){
   sigil(pt(tokens[e.fury.id]),'rage',duration*.55)
   const badge=tokens[e.fury.id].querySelector('.atk')
   badge.textContent=e.fury.atk;badge.classList.add('buff')
   parts.unshift('Мохолап · атака +2')
  }
  el('hint').textContent=parts.join('  ·  ')
  await delay(duration*.36);if(session!==run)return
  a.style.zIndex=''
  casualties(e.changes)
  for(const c of e.changes){
   fall(c,duration*.26)
   updateHP(c)
  }
  await delay(duration*(e.changes.some(c=>!c.hp)&&!reduced ? .39 : .26))
 }
 function finish(){
  if(phase!=='play')return
  clear();phase='result';weather.pause(true)
  impact(result.won?'win':result.draw?'steel':'loss')
  result.remaining.forEach((hp,id)=>{const t=tokens[id];t.style.zIndex='';t.classList.remove('marked')
   if(!army[id].empty){t.querySelector('.atk').textContent=result.attacks[id];if(result.attacks[id]>army[id].atk)t.querySelector('.atk').classList.add('buff')}
   updateHP({id,hp})})
  el('phase').textContent=result.won?'Победа':result.draw?'Ничья':'Поражение'
  const before=state
  if(!practice&&result.won){commit(apply(state,{type:'fight'}));ui()}
  const earned=experience(state)-experience(before),levelled=rank(state)>rank(before)
  const title=result.won?(sideSite?'Победа':enemy?(siege?'Крепость взята':'Патруль разбит'):'Страж повержен'):result.draw?'Ничья':sideSite?'Отряд отступил':enemy?'Противник устоял':'Страж удержал шлюз'
  message(title,result.won?(practice?'В строю осталось '+result.survivors+' из '+line.filter(isSoldier).length+'. Тренировка не меняет карту.':sideSite?.relic?'Охрана повержена. Выберите одну награду.':sideSite?'Получено '+prize(sideSite)+'.':enemy?(siege?(castles(state)===2?'Обе крепости ваши. Нажмите «Победа» на карте или продолжайте поход.':'Доход +30 золота в день. Вражеские точки освобождены.'):'Патруль разбит. Два хода можно штурмовать без осады и элитной охраны.'):ready(state)?'Вернитесь на карту, чтобы починить шлюз.':'Путь свободен. Для ремонта нужно ещё '+missing()+'.'):(line.includes(null)?'Потерь нет. В штабе можно нанять подкрепление или перевести бойцов из резерва.':'Потерь нет. Переставьте бойцов или соберите тройку в таверне.'))
  if(earned){
   el('summary').textContent=title+' · +'+earned+' опыта'
   if(finds(state)>finds(before)&&earned===50)el('hint').textContent='Патруль +30 · Разведка +20. '+label(state.pos)+' под вашим контролем.'
  }
  aux.textContent='К карте'
  engage.textContent=state.reward!=null?'Выбрать награду':(levelled||(!practice&&result.won&&unspent(state)))?'Выбрать талант':!practice&&result.won?'Продолжить':'Сменить строй'
 }
 async function fight(){
  clear();unlock();const session=run;phase='play';el('chief').hidden=true;render()
  el('phase').classList.remove('effects');result=resolve(line,kit,enemy,sandbox?null:campaignDrill(state),sandbox?0:arcana(state),leader)
  aux.textContent='Пропустить';engage.textContent='Пауза'
  message(gifts[kit.spell][0],spellText(kit,sandbox?0:arcana(state)))
  castSpell()
  await delay(620/speed);if(session!==run)return
  for(const e of result.events){
   while(phase==='paused'&&session===run)await delay(60)
   if(session!==run)return
   await playEvent(e,session)
  }
  if(session===run)finish()
 }
 aux.onclick=()=>{
  if(phase==='setup'){
   selection=-1;mark();learned=!learned;formationLabel()
   if(learned)message('Порядок ударов','Стороны ходят по очереди. Сначала первый ряд слева направо, затем тыл. Слева на портрете атака, справа жизнь.')
   else message('Выбор цели','Бьют ближайшего впереди. В ближнем бою оба наносят урон. Нажмите на портрет, чтобы узнать особенность.')
   aux.textContent=learned?'Цели':'Правила'
  }else if(phase==='result')close()
  else{phase='play';finish()}
 }
 engage.onclick=()=>{
  if(phase==='setup')return fight()
  if(phase==='result'){
   if(practice||!result.won)return setup()
   close();if(unspent(state))promote()
   return
  }
  phase=phase==='play'?'paused':'play';weather.pause(phase==='paused')
  if(phase==='paused')hush();else unlock()
  for(const fx of field.getAnimations({subtree:true})){
   if(phase==='paused'&&fx.playState==='running')fx.pause()
   else if(phase==='play'&&fx.playState==='paused')fx.play()
  }
  engage.textContent=phase==='paused'?'Дальше':'Пауза'
 }
 el('tactics').onclick=()=>{
  if(phase!=='setup')return
  book.open(practice,kit,k=>{
   kit=k
   if(!practice)commit(apply(state,{type:'kit',kit:k}))
   render();message(gifts[k.item][0]+' · '+gifts[k.spell][0],spellText(k,sandbox?0:arcana(state)))
  })
 }
 el('training').onclick=()=>open(true)
 return {open}
})()

// Portrait coordinates are shared by the roster, tavern and battlefield.
function paintFace(pic,k){
 if(k===20||k===21){
  pic.style.backgroundImage='url('+beastArt.src+')';pic.style.backgroundSize='200% 100%';pic.style.backgroundPosition=k===20?'left center':'right center';return
 }
 if(k>=14){
  const n=k-14
  pic.style.backgroundImage='url('+arrivals.src+')'
  pic.style.backgroundSize='304% 203%'
  pic.style.backgroundPosition=(n%3*50)+'% '+(n<3?0:100)+'%'
  return
 }
 const big=k>=10,n=big?k-10:k,per=big?2:3
 pic.style.backgroundImage='url('+(big?legends:faces).src+')'
 const size=(per*100+2)+'%'
 pic.style.backgroundSize=size+' '+size
 pic.style.backgroundPosition=n%per*100/(per-1)+'% '+Math.floor(n/per)*100/(per-1)+'%'
}
const town=(()=>{
 const root=el('town'),bars=['tavern','armyTab','buildTab'],tabs=['tabTavern','tabArmy','tabBuilding']
 const veil=el('veil'),area=el('scrollArea')
 let page=0,picked=-1,preview=1,moving=null
 const numeral=['','I','II','III']
 const compact=x=>x>=10000?(Math.floor(x/1000)+' тыс.'):String(x)
 const coin='<i class="coin"></i>',log='<i class="log"></i>'
 const name=k=>stats(k).name
 const activeCount=()=>state.line.filter(isSoldier).length
 function face(k,extra=''){
  const span=document.createElement('span');span.className='art '+extra;paintFace(span,k);return span
 }
 function say(a,b){
  el('news').firstElementChild.textContent=a
  el('news').lastElementChild.textContent=b
 }
 function note(){
  if(state.done)return say(state.conquest?'Долина взята':'Шлюз открыт','Разведка завершена. Начать новую партию можно на карте.')
  if(page===0){
   const pair=state.shop.find(k=>k!==null&&normalCopies(state,k)===2)
   if(pair!=null)return say('Можно собрать тройку','Наймите ещё один отряд «'+name(pair)+'». Три копии станут одной с удвоенными атакой и здоровьем.')
   if(!state.shop.some(isSoldier))return say('Все наняты','Завтра придут новые бойцы. Сменить состав сейчас можно за 15 золота.')
   return say(state.locked?'Предложения закреплены':'Три копии дают золотой отряд',state.locked?'Завтра бойцы останутся. Обновление и стройка заменят предложения.':'Нажмите на портрет, чтобы изучить умение. Бойцы в резерве тоже участвуют в объединении.')
  }
  if(page===1)return say('В строю '+activeCount()+' из 7','Нажмите на союз, чтобы узнать бонусы. Чтобы поменять бойцов местами, выберите два портрета.')
  if(state.level>=2&&state.branch===null)return say('Специализация города','Откройте постройку, чтобы сравнить отряды и стоимость. Выбор действует до конца похода.')
  if(state.branch!==null)return say(branches[state.branch].name,branches[state.branch].focus)
  const next=buildCost[state.level]
  if(!next)return say('Крепость достроена','Все 17 видов доступны. Штаб приносит 30 золота в день.')
  return say('Следующая ступень · '+stages[state.level], 'Стройка обновит таверну и увеличит доход на 15 золота в день.')
 }
 function toggleMap(on){
  for(const child of document.querySelectorAll('main > :not(#town)'))child.inert=!on
 }
 function open(){
  if(!loaded||busy||!root.hidden||!el('arena').hidden||dialog.open)return
  toggleMap(false);root.hidden=false;changePage(2)
 }
 function close(){
  if(root.hidden)return
  endDrag();hidePopup();root.hidden=true;toggleMap(true);ui()
 }
 function hidePopup(){
  veil.hidden=true
  for(const node of root.children)node.inert=false
 }
 function popup(title,body,action,fn){
  el('modal').firstElementChild.textContent=title
  const details=el('modalBody'),actions=el('modalActions')
  if(typeof body==='string')details.innerHTML=body;else details.replaceChildren(body)
  actions.replaceChildren()
  const simple=document.createElement('button')
  simple.textContent=action?'Отмена':'Понятно';simple.onclick=hidePopup;actions.append(simple)
  if(action){
   const b=document.createElement('button');b.id='approve';b.className='primary';b.textContent=action
   b.onclick=()=>{hidePopup();fn()};actions.append(b)
  }
  for(const node of root.children)node.inert=node!==veil
  veil.hidden=false;el('modal').scrollTop=0
 }
 function doCmd(cmd){
  const next=apply(state,cmd)
  if(next===state)return false
  commit(next);picked=-1;paint();return true
 }
 function changePage(i){
  endDrag();page=i;picked=-1;area.scrollTop=0
  preview=state.level
  paint();note()
 }
 function art(){
  root.dataset.house=state.branch??"forest"
  el('fortArt').style.backgroundPosition='50% '+((preview-1)*50)+'%'
  el('buildingRank').textContent=preview===state.level?'Штаб  ·  Уровень '+numeral[preview]:'Облик  ·  Уровень '+numeral[preview]
  const built=state.branch!==null&&preview===state.level
  const fort=el('fortArt')
  fort.style.backgroundImage=built?'var(--districtArt)':'url('+scene.src+')'
  fort.style.backgroundSize=built?'100% 204%':'100% 306%'
  if(built)fort.style.backgroundPosition='center '+(state.branch?'bottom':'top')
  el('location').textContent=built?branches[state.branch].name:stages[preview-1]
 }
 function paint(){
  const inc=income(state)
  el('cash').textContent=compact(state.gold);el('timber').textContent=compact(state.wood)
  el('profit').textContent=inc.gold&&!state.done?'+'+inc.gold:''
  el('production').textContent=inc.wood&&!state.done?'+'+inc.wood:''
  el('townDay').disabled=state.done;el('townDay').firstElementChild.textContent='День '+state.day
  bars.forEach((id,i)=>{el(id).hidden=i!==page;el(tabs[i]).setAttribute('aria-pressed',i===page?'true':'false')})
  el('deployed').textContent=activeCount()+'/7'
  art()
  ;[market,army,buildings][page]()
 }
 function badges(atk,hp,extra=false){
  return '<b class="value'+(extra?' bonus':'')+'">'+atk+'</b><b class="value life">'+hp+'</b>'
 }
 function detail(k,i){
  const u=stats(k),block=hireBlock(state,i),box=document.createElement('div')
  box.append(face(k,'previewFace'))
  const owned=normalCopies(state,k)
  const text=document.createElement('div')
  text.innerHTML='<p class="statText">Атака '+u.base+' · Здоровье '+u.max+'</p><p>'+u.skill+'</p><p class="starLine">'+(u.base*2)+' / '+(u.max*2)+' при объединении</p><p>Обычных копий в армии и резерве — '+owned+' из 3.</p>'+(block?'<p>'+block+'</p>':'')
  text.insertAdjacentHTML('afterbegin',recruitInfo(k));box.append(text)
  popup(u.name,box,block?'':'Нанять за '+hireCost(k),()=>hire(i))
 }
 function hire(i){
  const k=state.shop[i]
  if(k==null)return
  const gift=perk(state,k)
  const triple=normalCopies(state,k)===2,before=slotsOf(state)
  if(!doCmd({type:'hire',slot:i,rollId:state.rollId}))return
  const slot=slotsOf(state).findIndex((c,index)=>c!==null&&c!==before[index])
  const code=slotsOf(state)[slot],u=stats(code)
  const zone=slot>=7?'В резерве':slot<3?'В первом ряду':'В тылу'
  say(triple?'Золотой отряд · '+roster[k][0]:name(k)+' · '+zone.toLowerCase(),triple?zone+'. Атака '+u.base+', здоровье '+u.max+'. Две прежние копии объединились с новобранцем.':(slot>=7?'Все места на поле заняты. Поменяйте отряды во вкладке «Армия».':u.skill))
  if(gift)say((triple?'Золотой отряд · ':'')+name(k)+' · '+zone.toLowerCase(),gift)
  const mini=slot<7?el('minis').children[slot]:el('benchMinis').children[slot-7]
  if(mini&&!matchMedia('(prefers-reduced-motion:reduce)').matches)mini.animate([{transform:'scale(.55)',filter:'brightness(2.5)'},{transform:'scale(1.2)',offset:.5},{transform:'scale(1)'}],{duration:500})
  if(triple)popup('Золотой отряд','<div id="starPortrait"></div><p class="starLine">'+roster[k][0]+' · '+u.base+' / '+u.max+'</p><p>Три копии объединились. Базовые атака и здоровье удвоены. '+zone+'.</p><p>'+u.skill+'</p>'+(gift?'<p class="cityTip">'+gift+'</p>':''))
  if(triple)el('starPortrait').append(face(k,'previewFace'))
 }
 function market(){
  bondBar('shopBonds')
  const list=el('offers');list.replaceChildren()
  state.shop.forEach((k,i)=>{
   const offer=document.createElement('div');list.append(offer)
   if(k===null){
    offer.className='sold'
    offer.innerHTML='Нанят'
    return
   }
   const c=normalCopies(state,k),u=stats(k)
   offer.className='offer'+(c===2?' pair':'')
   const look=document.createElement('button');look.className='look';look.setAttribute('aria-label','Умение · '+u.name)
   look.innerHTML='<span class="picture">'+badges(u.base,u.max)+'</span><span class="offerName">'+u.name+'</span><span class="count">'+[1,2,3].map(n=>'<i class="'+(n<=c?'filled':'')+'"></i>').join('')+'<strong>'+(c===2?'Тройка':c+'/3')+'</strong></span>'
   const g=bondOf(k)
   look.querySelector('.count').insertAdjacentHTML('beforebegin','<span class="origin" style="color:'+g.color+'">'+g.name+'</span>')
   look.firstChild.prepend(face(k));look.onclick=()=>detail(k,i)
   const b=document.createElement('button');b.className='primary hire';b.dataset.offer=i
   b.disabled=!!hireBlock(state,i);b.innerHTML='Нанять '+coin+hireCost(k)
   b.setAttribute('aria-label','Нанять · '+u.name+' · '+hireCost(k)+' золота')
   b.onclick=()=>hire(i);offer.append(look,b)
  })
  el('refresh').disabled=state.done||state.gold<rerollCost
  el('freeze').disabled=state.done||!state.shop.some(isSoldier)
  el('freeze').setAttribute('aria-pressed',state.locked?'true':'false')
  el('freeze').lastElementChild.textContent=state.locked?'Открепить':'Закрепить'
  el('minis').replaceChildren(...state.line.map((c,i)=>slot(c,i,true)))
  el('benchMinis').replaceChildren(...state.bench.map((c,i)=>slot(c,i+7,true)))
 }
 function slot(code,i,mini=false,actor){
  const b=document.createElement('button');b.className='slot';b.dataset.slot=i
  if(code===null){
   b.classList.add('free');b.textContent='+';b.setAttribute('aria-label','Пустая ячейка '+(i+1))
  }else{
   const u=stats(code);b.append(face(u.kind));b.setAttribute('aria-label',u.name+' · '+(i+1))
   if(u.star)b.classList.add('golden')
   if(!mini)b.insertAdjacentHTML('beforeend',badges(actor?.atk??u.base,actor?.max??u.max,actor&&actor.atk>u.base))
  }
  if(!mini&&picked===i)b.classList.add('selected')
  b.onclick=e=>{
   if(mini){changePage(1);if(code!==null)select(i)}
   else if(!e.detail)select(i)
  }
  return b
 }
 function showBonds(){
  const groups=bondState(state.line)
  const active=new Set(state.line.filter(isSoldier).map(kindOf))
  const wrap=document.createElement('div')
  wrap.innerHTML='<p>Нужны разные виды в строю. Копии, золотая версия того же вида и резерв не увеличивают счётчик.</p>'
  for(const g of groups){
   const group=document.createElement('div')
   group.className='bondBox';group.style.setProperty('--tone',g.color)
   group.innerHTML='<strong>'+g.name+' · '+g.count+' в строю</strong><p>'+g.effect+' · 2 вида +'+g.factor+', 3 вида +'+g.factor*2+'.</p>'
   for(const k of g.kinds){
    const row=document.createElement('div');row.className='bondUnit'
    row.append(face(k),name(k))
    const status=document.createElement('span')
    status.textContent=active.has(k)?'В строю':state.bench.some(c=>c!==null&&kindOf(c)===k)?'Резерв':'—'
    if(active.has(k))status.style.color=g.color
    row.append(status);group.append(row)
   }
   wrap.append(group)
  }
  wrap.insertAdjacentHTML('beforeend','<p>Выучка до конца похода · здоровье переднего ряда +'+state.drill[0]+', тыла +'+state.drill[1]+'. Наём волка усиливает передний ряд, духа реки — тыл. Предел +3 на ряд.</p>')
  for(const k of sides)if(state[k].hall===1)wrap.insertAdjacentHTML('beforeend','<p>'+state[k].report+'</p>')
  popup('Союзы отрядов',wrap)
 }
 function bondBar(id){
  const holder=el(id)
  holder.replaceChildren()
  for(const g of bondState(state.line)){
   const btn=document.createElement('button')
   btn.style.setProperty('--tone',g.color)
   btn.className=g.bonus?'lit':''
   btn.innerHTML='<b>'+g.name+' · '+g.count+'</b><small>'+(g.bonus?g.short+' +'+g.bonus:'Нужно 2 вида')+'</small>'
   btn.onclick=showBonds;holder.append(btn)
  }
 }
 function recruitInfo(k){
  const g=bondOf(k),p=perk(state,k)
  return '<p style="color:'+g.color+'">'+g.name+' · '+g.effect.toLowerCase()+'</p>'+(p?'<p class="cityTip">При найме · '+p+'</p>':'')
 }
 function army(){
  bondBar('armyBonds')
  const units=formation(state.line,state.kit,null,campaignDrill(state),arcana(state))
  const nodes=slotsOf(state).map((c,i)=>slot(c,i,false,i<7?units[i]:null))
  el('lineA').replaceChildren(...nodes.slice(0,3));el('lineB').replaceChildren(...nodes.slice(3,7))
  el('reserve').replaceChildren(...nodes.slice(7))
  el('resN').textContent=state.bench.filter(isSoldier).length+'/4'
  const c=slotsOf(state)[picked]
  el('release').disabled=state.done||c==null||picked<7&&activeCount()===1
  el('release').textContent=c!=null?'Продать · '+sellValue(c):'Продать'
 }
 function swap(a,b){
  if(a===b)return
  if(!doCmd({type:'swap',slot:a,to:b})){
   if(a<7&&b>=7&&activeCount()===1)say('Нужен боец','Хотя бы один отряд должен остаться в строю.')
   else{picked=-1;army();note()}
   return
  }
  note()
 }
 function select(i){
  const code=slotsOf(state)[i]
  if(picked!==-1&&picked!==i&&!state.done)return swap(picked,i)
  if(code===null||picked===i){picked=-1;army();note();return}
  picked=i;army()
  const u=stats(code),actor=i<7?formation(state.line,state.kit,null,campaignDrill(state),arcana(state))[i]:null
  say(bondOf(code).name+' · '+u.name+' · '+(actor?.atk??u.base)+' / '+(actor?.max??u.max),u.skill)
 }
 function endDrag(){
  moving?.ghost?.remove();moving=null
 }
 const armyRoot=el('armyTab')
 armyRoot.onpointerdown=e=>{
  const b=e.target.closest('.slot')
  if(!b||e.button!==0||moving)return
  moving={button:b,slot:Number(b.dataset.slot),p:e.pointerId,x:e.clientX,y:e.clientY}
  armyRoot.setPointerCapture(e.pointerId)
 }
 armyRoot.onpointermove=e=>{
  const m=moving
  if(!m||m.p!==e.pointerId||state.done||m.button.classList.contains('free'))return
  if(!m.ghost&&Math.hypot(e.clientX-m.x,e.clientY-m.y)>7){
   const rect=m.button.getBoundingClientRect(),g=m.button.cloneNode(true)
   g.classList.add('floating');g.style.width=rect.width+'px';g.removeAttribute('data-slot');root.append(g);m.ghost=g
  }
  if(m.ghost){
   const r=m.ghost.offsetWidth/2
   m.ghost.style.left=(e.clientX-r)+'px';m.ghost.style.top=(e.clientY-r)+'px'
  }
 }
 armyRoot.onpointerup=e=>{
  const m=moving;if(!m||m.p!==e.pointerId)return
  endDrag()
  if(!m.ghost)return select(m.slot)
  const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('#armyTab .slot')
  if(b)swap(m.slot,Number(b.dataset.slot))
 }
 armyRoot.onpointercancel=endDrag
 function districtView(){
  const host=el('district'),b=branches[state.branch]
  host.replaceChildren()
  const head=document.createElement('div')
  head.className='cityHead'
  head.textContent=b?(state.serviceDay===state.day?'Следующий приказ завтра':'Один приказ в день'):(state.level<2?'Специализация со II уровня':'Выберите одну постройку')
  host.append(head)
  if(!b){
   const grid=document.createElement('div');grid.className='branches'
   branches.forEach((branch,j)=>{
    const card=document.createElement('button')
    card.className='branchCard'
    card.innerHTML='<div class="landscape b'+j+'"></div><strong>'+branch.name+'</strong><small>'+coin+' 60 &nbsp; '+log+' 2</small>'
    card.onclick=()=>{
     const [g,w]=districtCost,can=state.level>=2&&state.gold>=g&&state.wood>=w&&!state.done
     const pane=document.createElement('div')
     pane.innerHTML='<div class="landscape b'+j+'"></div><p>'+branch.focus+'</p><p>II · '+name(branch.units[0])+' &nbsp; / &nbsp; III · '+name(branch.units[1])+'</p><p>Раз в день можно нанять отряд за обычную цену. С III уровня вместо найма можно сделать отряд золотым за двойную цену.</p><p class="cityTip">Выбор до конца экспедиции. '+(state.level<2?'Сначала постройте заставу.':can?'После стройки останется '+quantities(state.gold-g,state.wood-w).replace(/^$/,'0')+'.':'Нужно 60 золота и 2 древесины.')+'</p>'
     popup(branch.name,pane,can?'Построить · 60 зол. и 2 дер.':'',()=>{
      if(doCmd({type:'district',branch:j})){
       preview=state.level;art();area.scrollTop=0
       say(branch.name+' · готово','Первый приказ можно отдать уже сегодня.')
      }
     })
    }
    grid.append(card)
   })
   host.append(grid)
  }else{
   for(const k of b.units){
    const row=document.createElement('div');row.className='orderRow'
    row.append(face(k))
    const title=document.createElement('strong');title.textContent=name(k);row.append(title)
    for(const train of [false,true]){
     const cost=hireCost(k)*(train?2:1),block=districtBlock(state,k,train)
     const action=document.createElement('button')
     action.innerHTML=(train?'Улучш. '+cost:'Найм '+cost)
     action.setAttribute('aria-label',(train?'Улучшить ':'Нанять ')+name(k)+' за '+cost)
     action.onclick=()=>{
      const u=stats(k),day=state.day,gift=train?'':perk(state,k)
      popup((train?'Улучшение · ':'Найм · ')+u.name,(train?'':recruitInfo(k))+'<p>'+u.skill+'</p><p>'+(train?'Первая обычная копия в строю или резерве станет золотой. Атака '+u.base+' → '+u.base*2+', здоровье '+u.max+' → '+u.max*2+'.':'Атака '+u.base+' · Здоровье '+u.max+'. '+(normalCopies(state,k)===2?'Три копии объединятся в золотой отряд.':''))+'</p><p>Цена — '+cost+' золота. Следующий приказ завтра.</p><p class="cityTip">'+block+'</p>',block?'':train?'Улучшить':'Нанять',()=>{
       if(doCmd({type:'service',k,day,train}))say(name(k)+(train?' · золотой отряд':' · готово'),gift||'Проверьте строй и резерв на вкладке «Армия».')
      })
     }
     if(block)action.className='blocked'
     row.append(action)
    }
    host.append(row)
   }
   const hint=document.createElement('small')
   hint.textContent=state.level<3?'На III уровне откроются второй отряд и улучшение.':'Улучшить обычный отряд до золотого. Цены в золоте.'
   host.append(hint)
  }
 }

 function buildings(){
  districtView()
  const host=el('stages');host.replaceChildren()
  stages.forEach((title,index)=>{
   const tier=index+1,b=document.createElement('button'),cost=buildCost[index]
   b.className='stage'+(preview===tier?' preview':'')
   b.innerHTML='<div class="tier">'+numeral[tier]+'</div><div><span><strong>'+title+'</strong><small>'+(state.level===tier?'Ваш штаб':state.level>tier?'Построено':coin+' '+cost[0]+' '+log+' '+cost[1])+'</small></span><span class="tierLine"><small class="more">'+(index?'+'+levelIncome[index]+' зол./день':'Старт')+'</small></span></div>'
   const tierLine=b.querySelector('.tierLine')
   for(const k of tiers[index]){const portrait=face(k);portrait.title=name(k);tierLine.insertBefore(portrait,tierLine.lastChild)}
   b.onclick=()=>{preview=tier;art();buildings();say('Новые отряды · '+numeral[tier],tiers[index].map(name).join(', ')+'.')}
   host.append(b)
  })
  const cost=buildCost[state.level],btn=el('build')
  btn.hidden=!cost;btn.disabled=state.done||!cost||state.gold<cost[0]||state.wood<cost[1]
  btn.innerHTML=cost?'Построить · '+stages[state.level]+' &nbsp; '+coin+cost[0]+' '+log+cost[1]:'Максимальный уровень'
  if(cost&&btn.disabled&&!state.done)btn.innerHTML='Для постройки нужно '+coin+cost[0]+' '+log+cost[1]
 }
 el('build').onclick=()=>{
  const level=state.level,[g,w]=buildCost[level]
  popup(stages[level],'<p>Потратить '+g+' золота и '+w+' древесины? В запасе останется '+(state.gold-g)+' золота и '+(state.wood-w)+' древесины.</p><p>Штаб будет приносить '+levelIncome[level]+' золота в день. В таверне сменятся все предложения, включая закреплённые.</p>','Построить',()=>{
   preview=level+1
   if(doCmd({type:'upgrade',level})){
    say(stages[level]+' · готово','Новые отряды уже в таверне. Доход штаба вырос на 15 золота в день.')
    el('fortArt').animate([{opacity:.42},{opacity:1}],{duration:400})
   }
  })
 }
 el('testArmy').onclick=()=>{close();arena.open(true)}
 el('release').onclick=()=>{
  const index=picked,code=slotsOf(state)[index]
  if(code==null)return
  popup('Продать отряд?','<p>'+name(code)+' покинет армию. Вы получите '+sellValue(code)+' золота.</p>','Продать',()=>{
   if(doCmd({type:'sell',slot:index,unit:code}))say('Отряд продан','Вы получили '+sellValue(code)+' золота.')
  })
 }
 el('refresh').onclick=()=>{
  const rollId=state.rollId
  function refresh(){if(doCmd({type:'reroll',rollId}))note()}
  if(state.locked)popup('Сменить предложения?','Закреплённые отряды уйдут. Обновление стоит 15 золота.','Обновить',refresh)
  else refresh()
 }
 el('freeze').onclick=()=>{if(doCmd({type:'lock'}))note()}
 el('townDay').onclick=()=>{
  const inc=income(state),kept=state.locked
  if(doCmd({type:'end'})){
   const msg=quantities(inc.gold,inc.wood)
   say('День '+state.day+(msg?' · +'+msg:''),state.dispatch+' '+(msg?'':'Для добычи займите шахту и лесопилку. ')+(kept?'Предложения сохранены на этот день.':'В таверне новые предложения.'))
  }
 }
 el('townHelp').onclick=()=>popup('Лесной штаб','<p>В городе со II уровня можно выбрать одну постройку. Она даёт один приказ в день — нанять бойца или с III уровня улучшить его. Штаб доступен с любой точки карты. В нём вы тратите только ресурсы этой партии. На ремонт шлюза оставьте 180 золота и 6 древесины.</p><p>Нажмите на портрет в таверне, чтобы узнать умение. Цена указана на кнопке найма. Предложения меняются каждый день. «Закрепить» удерживает их на одну смену дня.</p><p>Три обычные копии сразу превращаются в один золотой отряд с двойными базовыми атакой и здоровьем. Умение остаётся прежним.</p><p>В армии до семи отрядов и четыре места в резерве. В бою участвует только строй. Перетаскивайте портреты или нажимайте на две ячейки подряд.</p>')
 veil.onclick=e=>{if(e.target===veil)hidePopup()}
 tabs.forEach((id,i)=>el(id).onclick=()=>changePage(i))
 el('toArmy').onclick=()=>changePage(1)
 el('keep').onclick=open;el('returnMap').onclick=el('mapAgain').onclick=close
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden)veil.hidden?close():hidePopup()})
 return {open}
})()

function xpBar(s){
 const level=rank(s),xp=experience(s),min=milestones[level-1],max=milestones[level]
 const percent=max?100*(xp-min)/(max-min):100
 return '<div class="xpCaption"><b>Опыт · '+xp+(max?' / '+max:'')+'</b><span>'+(max?'До уровня '+numerals[level]+' · '+(max-xp):'Высший уровень')+'</span></div><div class="xpBar"><i style="width:'+percent+'%"></i></div>'
}
function skillEffect(k,n){
 return ['+'+n+' к атаке переднего ряда','+'+n+' здоровья всем союзникам','+'+n+' к силе заклинания'][k-6]
}
const treasure=document.createElement('dialog')
treasure.id='treasure';document.body.append(treasure)
treasure.oncancel=e=>e.preventDefault()
function openVault(){
 if(state.reward==null||treasure.open)return
 const pos=state.reward,{name,relic,supply}=sites.get(pos)
 treasure.innerHTML=`<small>${name}</small><h1>Выберите награду</h1>
 <div class="treasurePicks">
 <button data-pick="relic" data-tier="${relic}"><i></i><span><em>${quality[relic]} артефакт</em><b>${gifts[relic][0]}</b>${gifts[relic][1]}</span></button>
 <button data-pick="supplies"><i></i><span><em>Припасы</em><b>${supply[0]} золота</b>Древесина +${supply[1]}</span></button></div>
 <p>Забрать можно только одну награду.</p><button disabled class="primary">Подтвердить</button>`
 const buttons=treasure.querySelectorAll('[data-pick]'),confirm=treasure.querySelector('.primary')
 book.icon(buttons[0].firstChild,relic)
 buttons[1].firstChild.style.backgroundImage='url('+extra.src+')'
 let pick
 for(const b of buttons){
  b.setAttribute('aria-pressed','false')
  b.onclick=()=>{
   pick=b.dataset.pick
   for(const item of buttons)item.setAttribute('aria-pressed',String(item===b))
   treasure.querySelector('p').textContent=pick==='relic'?'Новый артефакт будет надет. Прежний останется у командира.':'Артефакт останется в сокровищнице без возможности вернуться.'
   confirm.disabled=false;confirm.textContent=pick==='relic'?'Взять и надеть':'Забрать припасы'
  }
 }
 confirm.onclick=()=>{
  const next=apply(state,{type:'claimVault',pos,pick})
  if(next===state)return
  commit(next);treasure.close()
  ui(pick==='relic'?gifts[relic][0]+' · '+gifts[relic][1]:'Получено '+supply[0]+' золота и '+supply[1]+' древесины.')
  if(unspent(state))promote()
 }
 treasure.showModal();treasure.scrollTop=0
}

const levelPanel=document.createElement('dialog')
levelPanel.id='promotion'
document.body.append(levelPanel)
function promote(){
 if(state.reward!=null||state.done||busy||!unspent(state)||levelPanel.open)return
 const available=unspent(state)
 levelPanel.innerHTML=`<div class="crest">КОМАНДИР · УРОВЕНЬ ${numerals[rank(state)-1]}</div>
 <h1>Выберите талант</h1>${xpBar(state)}
 <p>Свободных очков · ${available}. Можно усилить уже выбранный талант.</p>
 <div class="picks"></div><div class="decision"><button>Позже</button><button class="primary" disabled>Подтвердить</button></div>`
 const [later,accept]=levelPanel.querySelectorAll('.decision button')
 let selected=null
 for(const k of [6,7,8]){
  const n=skillRank(state.kit,k)
  const row=document.createElement('button')
  row.className='pickSkill'
  row.innerHTML='<i></i><span><b>'+gifts[k][0]+'</b><small>'+skillEffect(k,n+1)+'</small></span><em>'+numerals[n]+'</em>'
  book.icon(row.firstChild,k)
  row.setAttribute('aria-pressed','false')
  row.onclick=()=>{
   selected=k
   for(const btn of levelPanel.querySelectorAll('.pickSkill'))btn.setAttribute('aria-pressed',String(row===btn))
   accept.disabled=false
  }
  levelPanel.querySelector('.picks').append(row)
 }
 later.onclick=()=>levelPanel.close()
 accept.onclick=()=>{
  if(selected===null||!levelPanel.open||unspent(state)!==available)return
  const next=apply(state,{type:'kit',kit:{...state.kit,skills:[...state.kit.skills,selected]}})
  if(next===state)return
  commit(next);levelPanel.close()
  ui(gifts[selected][0]+' · '+skillEffect(selected,skillRank(state.kit,selected)))
  if(unspent(state))promote()
 }
 levelPanel.showModal();levelPanel.scrollTop=0
}

const book=(()=>{
 const panel=el('codex'),note=el('bookNote')
 let data,edit,save,preview
 function icon(n,k){
  n.style.backgroundSize=k>=9?'200% 200%':''
  if(k>=9){
   n.style.backgroundImage='url('+treasureArt.src+')'
   n.style.backgroundPosition=(k===10?0:100)+'% '+(k===9?0:100)+'%'
   return
  }
  n.style.backgroundImage='url('+badgesArt.src+')'
  n.style.backgroundPosition=(k%3*50)+'% '+[0,49,99][Math.floor(k/3)]+'%'
 }
 function render(){
  const count=preview?3:rank(data)-1,room=count-edit.skills.length
  el('book').innerHTML='<h1>Командир · уровень '+numerals[count]+'</h1>'+(preview?'<p>Тренировка · изменения не сохраняются.</p>':xpBar(data)+'<p>Разведка · '+finds(data)+'/4 · по 20 опыта за точку</p>')
  if(!preview){
   const progress=el('book').querySelector('p')
   progress.textContent='Разведка '+finds(data)+'/4 · '+finds(data)*20+' опыта · Бои · '+(totalXp(data)-finds(data)*20)+' опыта'
  }
  for(let row=0;row<3;row++){
   const label=document.createElement('h2')
   label.innerHTML=['Артефакт','Заклинание','Таланты'][row]+'<span>'+['Один на выбор','В начале боя','Свободно '+room+' из '+count][row]+'</span>'
   const div=document.createElement('div');div.className='choices'
   for(const k of [[0,1,2,9,10,11],[3,4,5],[6,7,8]][row]){
    const btn=document.createElement('button'),on=edit.item===k||edit.spell===k||edit.skills.includes(k)
    const unlocked=known(data,k)&&(row!==2||count>0)
    btn.className='gift'+(unlocked?'':' sealed');btn.dataset.gift=k
    btn.setAttribute('aria-pressed',on)
    const img=document.createElement('i');icon(img,k);btn.append(img,gifts[k][0])
    if(k>=9)btn.dataset.tier=k
    if(row===2&&on){btn.classList.add('ranked');img.dataset.count=skillRank(edit,k)}
    btn.onclick=()=>{
     let msg=row===1&&data.foe?spellText({...edit,spell:k},arcana(data)):gifts[k][1]
     if(row===0)msg=quality[k]+' · '+msg
     if(!unlocked)msg+=' Открытие — '+(gifts[k][2]||'уровень II')+'.'
     else if(row===0)edit.item=k
     else if(row===1)edit.spell=k
     else if(room){edit.skills.push(k);msg=skillEffect(k,skillRank(edit,k))}
     else msg=(on?skillEffect(k,skillRank(edit,k)):gifts[k][1])+'. Все очки заняты.'
     note.textContent=msg;render()
    }
    div.append(btn)
   }
   el('book').append(label,div)
   if(row===2&&edit.skills.length){
    const reset=document.createElement('button');reset.className='resetSkills';reset.textContent='Перераспределить очки'
    reset.onclick=()=>{edit.skills=[];note.textContent='Выберите таланты. Отмена вернёт прежние очки.';render()}
    el('book').append(reset)
   }
  }
 }
 function open(training,current,callback){
  preview=training;data=training?{mine:true,mill:true,loot:true,orb:true,patrolWins:3,relics:[9,10,11]}:state
  save=callback;edit={...current,skills:[...current.skills]}
  note.textContent='Каждый уровень даёт одно очко. Нажмите на талант повторно, чтобы усилить его.'
  render();panel.showModal();panel.scrollTop=0
 }
 el('discard').onclick=()=>panel.close()
 el('confirmKit').onclick=()=>{if(allowed(data,edit)){save(edit);panel.close()}}
 el('leaderBtn').onclick=()=>{if(loaded&&!busy&&!state.done)open(false,state.kit,k=>{commit(apply(state,{type:'kit',kit:k}));ui(gifts[k.item][0]+' · '+gifts[k.spell][0]+'. Бонусы действуют в каждом бою.')})}
 return {open,icon}
})()

function drawRival(c,badges){for(const k of sides)drawHouse(c,k,badges)}
const strongholds=new Map()
function groundedKeep(k){
 if(strongholds.has(k))return strongholds.get(k)
 const blue=k==='watch',tile=document.createElement('canvas')
 tile.width=640;tile.height=576
 const g=tile.getContext('2d')
 g.translate(320,448)
 const random=(i,j)=>roll(i,j,blue?35:71)
 function patch(x,y,w,h,tone){
  g.save();g.translate(x,y);g.scale(w,h)
  const f=g.createRadialGradient(0,0,0,0,0,1)
  f.addColorStop(0,tone+'ed');f.addColorStop(.53,tone+'9c');f.addColorStop(1,tone+'00')
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
 }
 const earth=blue?'#474c43':'#714224',ink=blue?'#081416':'#23140d'
 patch(0,-27,294,96,earth)
 patch(24,-33,269,79,ink)
 for(const side of [-1,1]){
  patch(side*137,-18,122,48,ink)
  patch(side*142,-14,89,25,'#080906')
 }
 patch(0,-23,147,25,'#0c0a08')
 // Threshold and worn paving fan out into the existing road.
 for(let row=0;row<4;row++){
  for(let i=-3;i<=3;i++){
   const x=i*19+(row%2)*8,y=-26+row*11+random(i,row)*3
   if(row>=2&&Math.abs(x)>55-row*8||row===3&&random(i,9)>.5)continue
   g.globalAlpha=1-row*.17
   g.fillStyle=ink;g.fillRect(x-9,y,19,12)
   g.fillStyle=(blue?['#69695e','#77786e','#81827a']:['#8e633b','#9a754f','#a88050'])[(i+row+3)%3]
   g.fillRect(x-9,y,17,9);g.fillStyle='#e9cc9077';g.fillRect(x-9,y,16,2)
  }
 }
 g.globalAlpha=1
 g.drawImage(keeps[k],-224,-448,448,448)
 for(const side of [-1,1]){
  for(let i=0;i<80;i++){
   const a=67+random(i,1+side)*172,x=side*a
   const y=-10+random(i,6+side)*33-Math.max(0,a-175)*.43
   const r=2+random(i,11+side)**2*10
   patch(x,y,r*2.1,r*1.05,ink)
   g.fillStyle=(blue?['#46504a','#3c4040','#596155']:['#5a3622','#533c29','#875535'])[i%3]
   g.beginPath();g.moveTo(x-r,y);g.lineTo(x-r*.65,y-r*.8);g.lineTo(x+r*.35,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r*.22);g.fill()
   g.fillStyle=blue?'#a3a890':'#c78c53';g.fillRect(x-r*.55,y-r*.8,r*.92,r*.22)
   if(i%3)continue
   for(let j=0;j<8;j++){
    g.strokeStyle=(blue?['#142c26','#275849','#47856a','#85a45d']:['#34290e','#735021','#966820','#dda231'])[j%4]
    g.lineWidth=2.5;g.beginPath();g.moveTo(x,y)
    g.lineTo(x+random(i,34+j)*23-12,y-3-random(i,45+j)*17);g.stroke()
   }
  }
 }
 strongholds.set(k,tile);return tile
}

function drawHouse(c,k,badges){
 const r=state[k],citadel=base(k),blue=k==='watch'
 const bx=X(citadel),by=Y(citadel)+.12,z=blue?3.48:3.25
 if(state.seen[citadel]){
  c.save()
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.drawImage(groundedKeep(k),bx-z*320/448,by-z,z*640/448,z*576/448)
  c.restore()
  hits.push([citadel,bx,by,z*.94,z])
 }
 badges.push(()=>{
 function badge(i,mark){
  const fort=i===citadel
  const x=fort?bx+(bx>N/2?-1:1)*z*.38:X(i),y=fort?by-z*.90:Y(i)-1.9
  c.save();c.translate(x,y);c.scale(1/unit,1/unit)
  c.beginPath();c.roundRect(-19,-10,38,20,7);c.fillStyle=r.lost?'#185935':blue?'#174980':'#89281f';c.fill();c.lineWidth=1.5;c.strokeStyle='#ffcf80';c.stroke()
  c.fillStyle='#fff3c3';c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(mark,0,0);c.restore()
 }
 if(state.seen[citadel])badge(citadel,r.lost?'+'+yieldOf(r):['','I','II','III'][r.level])
 if(r.lost)return
 for(const i of r.held)if(state.seen[i]&&(i!==r.pos||!inSight(state,i)))badge(i,blue?'Река':'Рой')
 if(r.rest||r.pos===citadel||!inSight(state,r.pos))return
 c.save();c.beginPath();r.trail.filter(i=>inSight(state,i)).forEach(i=>c.lineTo(X(i),Y(i)))
 c.strokeStyle=blue?'#64ccff':'#ff7752';c.lineWidth=.11;c.setLineDash([.18,.12]);c.stroke();c.restore()
 const x=X(r.pos),y=Y(r.pos)-(r.pos===state.pos?2.3:.6),rad=Math.max(.67,17/unit)
 c.save();c.beginPath();c.arc(x,y,rad,0,7);c.clip()
 const half=captains.width/2
 c.drawImage(captains,blue?half:0,0,half,captains.height,x-rad,y-rad,2*rad,2*rad)
 c.restore();c.strokeStyle=blue?'#64ccff':'#ff613d';c.lineWidth=.11;c.stroke()
 hits.push([r.pos,x,y+rad,rad*2,rad*2])
 })
}
const borough=document.createElement('dialog')
borough.id='borough'
document.body.append(borough)
function showConstruction(k,day,tab){
 const place=state[k],built=place.hall!==undefined
 const pane=borough.querySelector('.inside')
 const tabs=document.createElement('div')
 tabs.className='cityTabs'
 const change=building=>{
  for(const el of pane.children)el.hidden=!el.classList.contains("leaveCity")&&building!==el.classList.contains('projects')
  Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(building))))
  borough.scrollTop=0
 }
 for(const [i,name] of ['Гарнизон','Строительство'].entries()){
  const btn=document.createElement('button')
  btn.textContent=name;btn.onclick=()=>change(i===1);tabs.append(btn)
 }
 pane.before(tabs)
 const box=document.createElement('div');box.className='projects';pane.querySelector(".leaveCity").before(box)
 const lead=document.createElement('div')
 lead.className='blueprint';lead.textContent=built?'Построено до конца похода':'Одна постройка на город до конца похода'
 box.append(lead)
 const picks=[]
 const message=document.createElement('p');message.setAttribute('role','status')
 const confirm=document.createElement('button')
 confirm.className='buildHall';confirm.disabled=true
 let chosen=null
 for(const [i,name] of halls[k].entries()){
  if(built&&place.hall!==i)continue
  const row=document.createElement(built?'div':'button')
  row.className='hallRow'
  row.innerHTML=`<i style="background-position:${i*50}% ${k==='foe'?0:100}%"></i><div><span>${hallTypes[i]}</span><strong>${name}</strong><small>${hallEffects(k)[i]}</small></div>`
  if(!built){
   row.setAttribute('aria-pressed','false')
   row.onclick=()=>{
    chosen=i
    picks.forEach(el=>el.setAttribute('aria-pressed',String(row===el)))
    confirm.disabled=state.gold<hallCost.gold||state.wood<hallCost.wood
    confirm.textContent='Построить · '+name
   }
  }
  box.append(row);picks.push(row)
 }
 if(!built){
  const lack=[]
  if(state.gold<hallCost.gold)lack.push((hallCost.gold-state.gold)+' золота')
  if(state.wood<hallCost.wood)lack.push((hallCost.wood-state.wood)+' древесины')
  message.textContent='Цена · '+hallCost.gold+' золота и '+hallCost.wood+' древесины'+(lack.length?' · Не хватает '+lack.join(' и '):'')
  confirm.textContent='Выберите постройку'
  confirm.onclick=()=>{
   const next=apply(state,{type:'hall',day,side:k,choice:chosen})
   if(next===state)return
   commit(next);ui();enterCity('',true)
  }
  box.append(message,confirm)
 }else{
  message.textContent=place.hall===0?'Доход города · '+yieldOf(place)+' золота в день':place.hall===1?'Действует во всех сражениях похода.':spellText(state.kit,arcana(state))
  box.append(message)
 }
 change(tab)
}

function enterCity(note='',tab=false){
 const k=localAt(state)
 if(!k||state.done||busy)return
 const r=state[k],place=settlements[k],day=state.day
 borough.className=k
 borough.innerHTML=`<div class="skyline"><div>День ${day} · +${yieldOf(r)} золота в день</div><h2>${label(base(k))}</h2></div>
 <div class="purse"><b>${state.gold} золота</b><b>${state.wood} древесины</b></div>
 <div class="inside"><div class="works"><strong>${place.building}</strong><small>${r.works?'Восстановлено · доступен второй отряд':'Откроется отряд «'+stats(place.units[1]).name+'»'}</small></div>
 <div class="localTitle">Гарнизон <span>${day===r.hiredDay?'Найм завтра':'Один отряд в день'}</span></div>
 <div class="troops"></div>
 <p role="status"></p><button class="leaveCity">К карте</button></div>`
 const find=q=>borough.querySelector(q)
 const act=unit=>{
  const next=apply(state,{type:'local',day,side:k,unit})
  if(next===state)return
  const merged=unit!==null&&normalCopies(state,unit)===2
  const reserve=next.bench.some((v,i)=>v===unit&&state.bench[i]!==v)
  commit(next);ui()
  enterCity(unit===null?'Постройка восстановлена.':merged?'Собрана тройка · '+stats(unit+100).name:stats(unit).name+' · '+(reserve?'в резерве':'отряд нанят'))
 }
 if(!r.works){
  const b=document.createElement('button')
  b.innerHTML='Восстановить · '+worksCost[0]+' золота и '+worksCost[1]+' древесины'
  b.disabled=!!localBlock(state,k,null);b.onclick=()=>act(null)
  find('.works').append(b)
 }
 for(const unit of place.units){
  const u=stats(unit),copies=normalCopies(state,unit),stop=localBlock(state,k,unit)
  const row=document.createElement('article')
  row.innerHTML=`<i></i><div><strong>${u.name}</strong><small>Атака ${u.base} · Здоровье ${u.max}</small></div><button></button><small>${u.skill} ${perk(state,unit)}</small>`
  paintFace(row.querySelector('i'),unit)
  const buy=row.querySelector('button')
  buy.textContent=stop?(stop.startsWith('Мест')?'Нет мест':stop.startsWith('Нужно')?'Мало золота':stop):(copies===2?'Тройка':'Нанять')+' · '+hireCost(unit)
  buy.disabled=!!stop;buy.onclick=()=>act(unit)
  find('.troops').append(row)
 }
 find('p').textContent=note||(!r.works&&localBlock(state,k,null))||'В строю '+state.line.filter(isSoldier).length+'/7 · В резерве '+state.bench.filter(isSoldier).length+'/4'
 find('.leaveCity').onclick=()=>borough.close()
 showConstruction(k,day,tab)
 if(!borough.open){borough.showModal();borough.scrollTop=0}
}

const overview=document.createElement('dialog')
overview.id='overview'
overview.innerHTML='<h1>Долина Фелларии</h1><p id="explored"></p><canvas width="640" height="640" id="chart" aria-label="Обзор долины"></canvas><div class="legend"><b>Отряд</b> · <span>Находки</span> · <em>Крепости</em></div><p>Нажмите на карту, чтобы проложить путь. В тумане отряд дойдёт до края разведанной области.</p><div id="expeditions"></div><button id="closeChart">К карте</button>'
document.body.append(overview)
const mini=document.createElement('canvas')
mini.width=mini.height=160
const lens=document.createElement('button')
lens.id='lens';lens.setAttribute('aria-label','Обзор долины');lens.append(mini)
document.querySelector('nav').append(lens)
const dotColor=k=>k==='foe'?'#ff6f51':'#71c5ff'
function paintChart(target){
 const g=target.getContext('2d'),scale=target.width/N,big=target!==mini
 g.setTransform(scale,0,0,scale,0,0)
 g.fillStyle='#0b1822';g.fillRect(0,0,N,N)
 for(let i=0;i<tiles.length;i++){
  if(!state.seen[i])continue
  const x=X(i),y=Y(i)
  g.fillStyle=tiles[i]===-2?'#3184a4':tiles[i]===-1?'#638050':ridge(x,y)?'#636961':'#285442'
  g.fillRect(x,y,1,1)
  const zone=land(x,y)
  if(zone&&tiles[i]!==-2){
   g.fillStyle=zone===1?(tiles[i]===-1?'#e7f4ff':'#88aac0'):(tiles[i]===-1?'#edc273':'#ac5930')
   g.fillRect(x,y,1,1)
  }else if(tiles[i]!==-2){
   g.globalAlpha=Math.abs(regions[i])*.84
   g.fillStyle=regions[i]>0?(tiles[i]<0?'#be733b':'#6b3525'):(tiles[i]<0?'#4d919f':'#173951')
   g.fillRect(x,y,1,1);g.globalAlpha=1
  }
 }
 g.save();g.beginPath()
 for(let i=0;i<tiles.length;i++)if(state.seen[i])g.rect(X(i),Y(i),1,1)
 g.clip();g.strokeStyle='#d0ac71';g.lineWidth=big?.38:.64;g.lineJoin='round'
 for(const road of roads){
  g.beginPath()
  for(const [x,y] of road)g.lineTo(x+.5,y+.5)
  g.stroke()
 }
 g.restore()
 const dot=(i,color,r,square=false)=>{
  const x=X(i)+.5,y=Y(i)+.5
  g.fillStyle=color;g.strokeStyle='#171412';g.lineWidth=.19;g.beginPath()
  if(square)g.rect(x-r,y-r,r*2,r*2);else g.arc(x,y,r,0,7)
  g.fill();g.stroke()
 }
 if(big){
  for(const [i] of sites)if(state.seen[i]&&discovery(state,i))dot(i,sites.get(i).relic?'#e8a2ff':'#ffe897',sites.get(i).relic?.72:.46)
  for(const i of names.keys())if(state.seen[i]&&!(i===chest&&state.loot))dot(i,i===home?'#81f29c':'#ffd463',.64,true)
 }
 for(const {goal} of northlands)if(state.seen[goal])dot(goal,state.taken?.includes(goal)?'#81f29c':'#ffd75e',.8,true)
 for(const k of sides){
  const r=state[k]
  if(state.seen[base(k)])dot(base(k),r.lost?'#81f29c':dotColor(k),1,true)
  if(!r.lost&&!r.rest&&r.pos!==base(k)&&inSight(state,r.pos))dot(r.pos,dotColor(k),.74)
 }
 g.lineWidth=big?.12:.28;g.strokeStyle='#fff9dba6'
 g.strokeRect(cx+.5-w/unit/2,cy+.5-h/unit/2,w/unit,h/unit)
 if(big)for(const i of plan)dot(i,'#e1ff8a',.29)
 dot(state.pos,'#ffe57c',big?.98:1.45);dot(state.pos,'white',.5)
}
function travel(i){
 if(state.done){cx=X(i);cy=Y(i);draw();return}
 const hidden=!state.seen[i]
 plan=route(state,i,hidden)
 const end=plan.at(-1)??state.pos
 cx=X(end);cy=Y(end)
 ui(plan.length?(hidden?'Разведка · '+plan.length+' ш. до границы видимости.':null):'Путь закрыт или вы уже на месте. Выберите другую дорогу.')
}
lens.onclick=()=>{
 if(!loaded||busy)return
 el('explored').textContent='Карта № '+mapNumber+' · Открыто '+Math.round(state.seen.filter(Boolean).length*100/tiles.length)+'%'
 const actions=el('expeditions');actions.replaceChildren()
 for(const k of sides){
  const i=base(k),b=document.createElement('button')
  b.style.borderColor=dotColor(k)
  b.textContent=state.seen[i]?label(i):'Разведать '+(X(i)>15?'восток':'юго-запад')
  b.onclick=()=>{overview.close();travel(i)}
  actions.append(b)
 }
 for(const zone of northlands){
  const b=document.createElement('button')
  b.textContent=state.seen[zone.goal]?zone.hall+(state.taken?.includes(zone.goal)?' ✓':''):zone.name
  b.style.borderColor=zone===northlands[0]?'#97daff':'#ffbc5d'
  b.onclick=()=>{overview.close();travel(state.seen[zone.via]||state.seen[zone.goal]?zone.goal:zone.via)}
  actions.append(b)
 }
 paintChart(el('chart'));overview.showModal();overview.scrollTop=0
}
el('chart').onclick=e=>{
 const r=e.target.getBoundingClientRect()
 const i=key(Math.min(N-1,Math.floor((e.clientX-r.left)*N/r.width)),Math.min(N-1,Math.floor((e.clientY-r.top)*N/r.height)))
 overview.close();travel(i)
}
el('closeChart').onclick=()=>overview.close()

const intel=document.createElement('dialog')
intel.id='intel';document.body.append(intel)
el('training').setAttribute('aria-label','Тренировка')
function leaderCard(k){
 const box=document.createElement('div'),m=commanders[k]
 box.className='marshal '+k
 box.innerHTML='<i></i><div><b>'+m.title+' · '+m.skill+'</b><small>'+m.effect+'</small><small>'+m.tactic+'</small></div>'
 box.firstChild.style.backgroundImage='url('+captains.src+')'
 return box
}
function siegeMenu(){
 const k=siegeAt(state),r=state[k],d=route(state,r.pos).length
 intel.innerHTML='<h1>'+label(state.pos)+'</h1><div class="frontier '+k+'"><b>Гарнизон · '+r.level+' ур.</b><div class="band"></div><small>Золотая рамка — элитный отряд</small></div>'
 intel.querySelector('.frontier').prepend(fortPortrait(k))
 if(!r.rest)intel.append(leaderCard(k))
 for(const code of garrison(state,k)){
  const icon=document.createElement('i');paintFace(icon,kindOf(code));icon.title=stats(code).name
  if(elite(code))icon.style.cssText+=';border-color:#ffdd55;box-shadow:0 0 0 2px #be7522,0 0 10px #ffdb6180'
  intel.querySelector('.band').append(icon)
 }
 intel.insertAdjacentHTML('beforeend','<p>Проведите ночь у стен. Утром можно штурмовать, но гарнизон может усилиться. Уход от стен снимает осаду.</p><button id="camp" class="primary">Разбить лагерь · конец хода</button><p>Или разбейте патруль. На два хода крепость лишится элитной охраны, а штурм станет доступен без подготовки.</p>')
 el('camp').onclick=()=>{intel.close();el('end').click()}
 const patrol=document.createElement('button');patrol.className='loc'
 patrol.disabled=!d||!inSight(state,r.pos)
 patrol.textContent=!inSight(state,r.pos)?'Патруль вне поля зрения':d?'К патрулю · '+d+' ш.':r.pos===state.pos?'Патруль ещё в крепости':'Путь к патрулю перекрыт'
 patrol.onclick=()=>{intel.close();plan=route(state,r.pos);cx=X(r.pos);cy=Y(r.pos);ui()}
 intel.append(patrol)
 const back=document.createElement('button');back.textContent='К карте';back.onclick=()=>intel.close();intel.append(back)
 intel.showModal();intel.scrollTop=0
}
el('scout').onclick=()=>{
 if(busy||!loaded)return
 const n=castles(state)
 intel.innerHTML='<h1>Борьба за долину</h1><small>Захвачено · '+n+'/2 &nbsp; · &nbsp; Золото в день +'+rent(state)+'</small>'
 function row(i,title,desc){
  const b=document.createElement('button');b.className='loc'
  const d=route(state,i).length
  b.innerHTML=title+'<span>'+desc+(d?' · '+d+' ш.':i===state.pos?' · здесь':'')+'</span>'
  b.onclick=()=>{intel.close();if(!state.seen[i])return travel(i);cx=X(i);cy=Y(i);plan=state.done?[]:route(state,i);ui(state.pos===i?arrival(i):plan.length?'':'Путь перекрыт. Подойдите ближе.')}
  intel.append(b)
 }
 if(n===2&&!state.done){
  const win=document.createElement('button');win.className='primary';win.textContent='Завершить поход победой'
  win.onclick=()=>{commit(apply(state,{type:'conquer'}));plan=[];intel.close();ui();show('victory')}
  intel.append(win)
 }
 for(const k of sides){
  const r=state[k],a=garrison(state,k)
  if(!state.seen[base(k)]){row(base(k),titles[k],X(base(k))>15?"Разведать восток":"Разведать юго-запад");if(!r.rest&&inSight(state,r.pos)) {intel.append(leaderCard(k));row(r.pos,commanders[k].title+" · "+r.army.length,"Перехват")}continue}
  const card=document.createElement('div');card.className='frontier '+k
  card.innerHTML='<b>'+titles[k]+'</b> · '+(r.lost?'Ваша крепость':'Гарнизон · '+r.level+' ур.')+'<div class="band"></div><small></small>'
  card.querySelector('small').textContent=r.lost||inSight(state,r.pos)?r.report:'Патруль вне поля зрения.'
  if(!r.lost)for(const code of a){
   const icon=document.createElement('i');paintFace(icon,kindOf(code));if(elite(code))icon.style.cssText+=';border-color:#ffdd55;box-shadow:0 0 0 2px #be7522,0 0 10px #ffdb6180';icon.title=stats(code).name;card.querySelector('.band').append(icon)
  }
  card.prepend(fortPortrait(k))
  intel.append(card)
  if(!r.lost)intel.append(leaderCard(k))
  row(base(k),label(base(k)),siegeStatus(state,k))
  if(!r.lost&&!r.rest&&r.pos!==base(k)&&inSight(state,r.pos))row(r.pos,commanders[k].title+' · '+r.army.length,'Перехват')
 }
 for(const i of outposts){
  const k=sides.find(k=>state[k].held.includes(i))
  row(i,label(i),k?titles[k]:(i===mill?state.mill:state.mine)?'Ваша':'Свободна')
 }
 intel.insertAdjacentHTML('beforeend','<p>Золотая рамка отмечает элитный отряд. Проведите ночь у стен или разбейте патруль. Пока он восстанавливается, можно штурмовать сразу, без элитной охраны. Свободную точку можно занять без боя. Штурм крепости выводит соперника из игры. Захватите обе или откройте шлюз.</p>')
 const close=document.createElement('button');close.textContent='К карте';close.onclick=()=>intel.close();intel.append(close)
 intel.showModal();intel.scrollTop=0
}
