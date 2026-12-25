// Each trigger fires at most once per resolved wave. Generated bonuses never
// count as extra tiles, so chains cannot trigger themselves.
const sources=['Клинок','Бастион','Сердце','Монета','Кристалл','Кирка','Четвёрка','Каскад']
const triggers=['Собраны мечи','Собраны щиты','Собраны сердца','Собраны монеты','Собраны кристаллы','Собраны кирки','От 4 фишек в волне','Со второй волны хода']
const suffix=['ярости','стали','жизни','богатства','грозы','глубин']
const effects=['к урону','к броне','к лечению','золота','к заряду','руды']
const amounts=[[3,6,10],[2,4,7],[2,4,6],[5,10,18],[1,2,3],[3,6,12]]
export type Ranks=Partial<Record<string,number>>
export type Perk={rarity?:"rare"|"legend",id:string,title:string,kind:number,condition:string,unit:string,values:number[],from:number}
function special(id:string,title:string,kind:number,condition:string,unit:string,values:number[],from=0):Perk{
 return {id,title,kind,condition,unit,values,from}
}
export const catalog:Perk[]=[
 ...sources.flatMap((name,i)=>suffix.map((word,j)=>special('w'+i+j,name+' '+word,j,triggers[i],effects[j],amounts[j],
  i===4||j===4?6:i===5?2:0))),
 {...special('tempo','Пески времени',4,'На каждый ход серии','мс к таймеру серии',[500,1000,1500],5),rarity:'rare'},
 {...special('steel','Каменная кожа',5,'За каждую кирку','к броне',[1,2,3],5),rarity:'rare'},
 {...special('pulse','Пульс маны',2,'За волну с сердцами с 7-го этажа','к заряду',[1,2,3],5),rarity:'rare'},
 {...special('rhythm','Третий вздох',2,'Каждый третий ход серии','HP',[6,10,15],10),rarity:'legend'},
 {...special('aegis','Эгида звёзд',1,'При входе за каждую готовую ульту','к броне',[3,5,7],10),rarity:'legend'},
 {...special('surge','Перегрузка',0,'За каждый лишний заряд в волне при полном запасе','урона',[2,3,4],10),rarity:'legend'},
 special('leech','Вампиризм',2,'За волну с мечами','% от базового урона мечей в HP',[10,20,35]),
 special('overflow','Живая броня',1,'При полном HP','% избытка лечения в броню',[35,65,100]),
 special('bash','Удар щитом',0,'За волну с мечами','% текущей брони к урону',[25,50,100]),
 special('fort','Крепость',1,'Постоянно','к пределу брони',[10,20,40]),
 special('rest','Передышка',2,'При входе на этаж','HP',[5,10,18]),
 special('start','Авангард',1,'При входе на этаж','брони',[6,12,20]),
 special('blood','Последний рубеж',0,'Мечи при HP ≤ 40','к урону за меч',[2,4,7]),
 special('block','Проводник',4,'Когда броня поглощает урон','к заряду',[1,2,3],6),
 special('reserve','Резерв магии',4,'С 7-го этажа','к лимиту ульт',[1,2,3],5),
 special('refund','Эхо магии',4,'После ульты','к заряду',[1,2,4],6),
 special('renew','Второе дыхание',2,'При активации ульты','HP',[6,12,22],6),
 special('mine','Золотая жила',3,'За каждую собранную кирку','золота',[1,2,4],2),
 special('forge','Кузница',5,'За каждую собранную монету','руды',[1,2,3])
]
const records=new Map(catalog.map(p=>[p.id,p]))
export function value(r:Ranks,id:string){
 return records.get(id)?.values[(r[id]??0)-1]??0
}
export function owned(r:Ranks){return catalog.filter(p=>r[p.id])}
export const requiresMagic=(id:string)=>/^w[0-7]4$/.test(id)||['pulse','aegis','surge','block','reserve','refund','renew'].includes(id)
export function offers(r:Ranks,seed:number,round:number,solo=false){
 const options=catalog.filter(p=>(!solo||!requiresMagic(p.id))&&p.from<=round&&(r[p.id]??0)<3)
 const pool=options.filter(p=>!r[p.id]),upgrades=options.filter(p=>r[p.id])
 function take(list:Perk[]){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return list.splice(Math.floor(seed/4294967296*list.length),1)[0]
 }
 const result=upgrades.length?[take(upgrades)]:[]
 function include(p:Perk){
  result.push(p)
  for(const list of [pool,upgrades]){
   const i=list.indexOf(p)
   if(i>=0)list.splice(i,1)
  }
 }
 if(!solo&&round===5&&!r.reserve)include(records.get('reserve')!)
 const tier=round===5?'rare':round===10||round===15?'legend':undefined
 if(tier){
  const fresh=pool.filter(p=>p.rarity===tier)
  if(fresh.length)include(take(fresh))
 }
 while(result.length<3&&(pool.length||upgrades.length))result.push(take(pool.length?pool:upgrades))
 return result
}
export function raise(r:Ranks,id:string){
 if(!records.has(id)||(r[id]??0)>=3)return r
 return {...r,[id]:(r[id]??0)+1}
}
export function bonuses(r:Ranks,count:number[],chain:number){
 const totals=[0,0,0,0,0,0]
 const active=[...count,count.reduce((a,b)=>a+b,0)>=4?1:0,chain>1?1:0]
 for(const id of Object.keys(r)){
  if(id.startsWith('w')&&active[Number(id[1])])totals[Number(id[2])]+=value(r,id)
 }
 return totals
}

export const trades=[
 {name:'Хранитель часов',id:'tempo',currency:'gold',price:40},
 {name:'Кузнец глубин',id:'steel',currency:'ore',price:30},
 {name:'Лесная ведунья',id:'pulse',currency:'gold',price:40}
] as const
export function tradeAt(room:number,solo=false){
 const trade=solo&&room===5?{...trades[2],id:'rest'}:trades[room-3]
 return trade?{...trade,perk:records.get(trade.id)!}:undefined
}
