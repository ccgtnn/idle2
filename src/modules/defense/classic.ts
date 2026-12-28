import {lastStage,perRegion} from '../../core/territories'
export type Point={x:number,y:number}
export type Hero={id:string,name:string,stars:number,copies:number,skill:number,image?:string}
const points=(pairs:number[][])=>pairs.map(([x,y])=>({x,y}))
export const pads=points([[320,692],[533,680],[750,640],[390,1040],[590,1030],[806,1010],[433,1440],[686,1370],[340,1650],[850,1720]])
const path=points([[240,260],[330,395],[470,460],[780,460],[890,520],[945,617],[939,704],[868,782],[750,836],[395,835],[265,885],[190,975],[181,1065],[250,1150],[376,1200],[510,1200],[756,1178],[880,1215],[950,1300],[970,1390],[919,1470],[821,1520],[658,1584],[588,1660],[575,1770],[575,1890]])
export const roadLine=path.map(p=>p.x+","+p.y).join(" ")
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
const lengths=path.slice(1).map((p,i)=>dist(p,path[i]))
export const end=lengths.reduce((a,b)=>a+b)
export function onRoad(d:number){
 for(let i=0;i<lengths.length;i++){
  const n=lengths[i],a=path[i],b=path[i+1]
  if(d<=n)return {x:a.x+(b.x-a.x)*d/n,y:a.y+(b.y-a.y)*d/n,angle:Math.atan2(b.y-a.y,b.x-a.x)}
  d-=n
 }
 return {...path.at(-1)!,angle:Math.PI/2}
}
// Units are map pixels, cooldowns in ticks of 50 ms.
export const skills=[
 {name:'Бронебойный болт',cost:85,range:414,power:44,delay:20},
 {name:'Быстрые иглы',cost:55,range:307,power:12,delay:7},
 {name:'Капкан · остановка',cost:70,range:325,power:35,delay:27},
 {name:'Бомба · взрыв',cost:105,range:330,power:42,delay:32},
 {name:'Камень · дальний удар',cost:135,range:490,power:87,delay:42},
 {name:'Печать · замедление',cost:80,range:325,power:19,delay:23}
]
export const queenKind=6
export const bugs=['Рабочий','Бегун','Панцирник','Рогач','Кислотник','Резак','Матка роя']
export const health=[85,52,165,460,125,310,2400],speed=[5,9,3.9,3.3,5,6.8,3.2],loot=[5,4,9,18,8,15,75]
const orders=['000000','00010010','110001100','200001001','0200011200','10111020110','22000110002','0003000111','12102120121','30022000013','400100240110','22400100311','144011122003','305110240015','221160001152']
export const waves=orders.map((line,i)=>Array.from(line.repeat(i<4||i===orders.length-1?1:2),Number))
type Unit={watchRadius?:number,hero:Hero,level:number,spent:number,delay:number,priority:number,acid:number}
type Bug=Point&{elite?:number,shield?:number,brood?:{rage:boolean,clock:number,children:number},id:number,k:number,hp:number,max:number,d:number,angle:number,slow:number,stop:number}
type Shot={from:Point,to:Point,target:number,ticks:number,total:number,power:number,k:number}
type Effect=Point&{ticks:number,k:number,value:number,id:number,kill:boolean}
export function start(team:Hero[],stage=1){
 if(!Number.isInteger(stage)||stage<1||stage>lastStage)throw Error('Неизвестный этап')
 const strength=1+(stage-1)*.003+(stage%perRegion===0 ? .06 : 0)
 return {team,strength,units:pads.map(():Unit|null=>null),gold:200,lives:20,wave:0,tick:0,spawn:0,
  phase:'ready' as 'ready'|'fight'|'lost'|'won',enemies:[] as Bug[],shots:[] as Shot[],fx:[] as Effect[]}
}
export type Battle=ReturnType<typeof start>
export const free=(b:Battle,h:Hero)=>h.copies-b.units.filter(t=>t?.hero.id===h.id).length
export const price=(u:Unit)=>Math.round(skills[u.hero.skill].cost*u.level*.8)
export const power=(u:Unit)=>Math.round(skills[u.hero.skill].power*(1+.86*(u.level-1)))
export const range=(u:Unit)=>u.watchRadius??skills[u.hero.skill].range+12*(u.level-1)
export function place(b:Battle,i:number,id:string){
 const h=b.team.find(a=>a.id===id)
 if(!h||!pads[i]||b.units[i]||free(b,h)<1||b.gold<skills[h.skill].cost)return
 const spent=skills[h.skill].cost
 b.gold-=spent
 b.units[i]={hero:h,level:1,spent,delay:0,priority:0,acid:0}
}
export function upgrade(b:Battle,i:number){
 const u=b.units[i]
 if(!u||u.level>=u.hero.stars||price(u)>b.gold)return
 b.gold-=price(u);u.spent+=price(u);u.level++
}
export function sell(b:Battle,i:number){
 const u=b.units[i]
 if(u){b.gold+=Math.floor(u.spent*.75);b.units[i]=null}
}
export function launch(b:Battle){
 if(b.phase!=='ready')return
 b.fx=[];b.phase='fight';b.wave++;b.spawn=0;b.tick=0
}
function spawnBug(k:number,id:number,d:number,max:number):Bug{
 return {...onRoad(d),k,d,max,hp:max,id,stop:0,slow:0,
  brood:k===queenKind?{rage:false,clock:0,children:0}:undefined}
}
export function queenAction(e:Bug){
 const q=e.brood
 if(!q)return ''
 if(!q.rage)return q.clock>=78?'Призыв роя':'Матка роя'
 return q.clock>=82?'Рывок!':q.clock>=48?'Готовит рывок':'Ярость'
}
function marchQueen(b:Battle,e:Bug){
 const q=e.brood!
 if(!q.rage&&e.hp<=e.max/2){
  q.rage=true;q.clock=0;e.stop=0;e.slow=0
 }
 q.clock++
 if(!q.rage&&q.clock===110){
  for(let j=0;j<3;j++){
   b.enemies.push(spawnBug(j===1?1:0,1000+(++q.children),Math.max(0,e.d-72*j),180))
  }
  q.clock=0
 }
 const dash=q.rage&&q.clock>=82
 const stride=dash?13:q.rage&&q.clock>=48?0:q.rage?4.6:speed[e.k]
 e.d+=stride*(e.slow>0?.8:1)
 if(q.rage&&q.clock===98)q.clock=0
}
function impact(b:Battle,s:Shot){
 const k=s.k,r=[0,0,70,124,84,110][k]
 for(const e of b.enemies){
  if(e.hp<=0||(e.id!==s.target&&(!r||dist(e,s.to)>r)))continue
  const hit=Math.round(s.power*(e.k===2&&k!==0?.65:1))
  e.hp-=hit
  if(k===5)e.slow=e.brood?18:38
  if(k===2)e.stop=e.brood?4:12
  if(e.hp<=0)b.gold+=loot[e.k]
  b.fx.push({x:e.x,y:e.y,ticks:10,k,value:hit,id:e.id,kill:e.hp<=0})
 }
}
export function step(b:Battle){
 if(b.phase!=='fight')return
 const line=waves[b.wave-1]
 if(b.spawn<line.length&&b.tick%Math.max(10,21-b.wave)===0){
  const k=line[b.spawn++],max=Math.round(health[k]*b.strength*(1+.17*(b.wave-1)))
  b.enemies.push(spawnBug(k,b.spawn,0,max))
 }
 b.tick++
 b.fx=b.fx.filter(f=>--f.ticks>0)
 for(const e of [...b.enemies]){
  if(e.stop>0)e.stop--
  else if(e.brood)marchQueen(b,e)
  else e.d+=speed[e.k]*(e.slow>0?.58:1)*(e.k===5&&e.hp<e.max/2?1.3:1)
  if(e.slow>0)e.slow--
  Object.assign(e,onRoad(e.d))
  if(e.d>=end)b.lives=Math.max(0,b.lives-(e.brood?20:e.k===3?4:1))
  if(e.k===4&&b.tick%60===0){
   const i=b.units.findIndex((u,j)=>u&&dist(e,pads[j])<300)
   if(i>=0)b.units[i]!.acid=50
  }
 }
 b.enemies=b.enemies.filter(e=>e.d<end)
 if(!b.lives){b.phase='lost';return}
 b.shots=b.shots.filter(s=>{
  const t=b.enemies.find(e=>e.id===s.target&&e.hp>0)
  if(t)s.to={x:t.x,y:t.y}
  if(--s.ticks>0)return true
  impact(b,s);return false
 })
 b.enemies=b.enemies.filter(e=>e.hp>0)
 b.units.forEach((u,i)=>{
  if(!u)return
  if(u.acid>0)u.acid--
  if(u.delay>0){u.delay--;return}
  const k=u.hero.skill,p=pads[i]
  const score=(e:Bug)=>[e.d,e.hp,speed[e.k],-e.hp,e.brood?end+1:e.d][u.priority]
  const t=b.enemies.filter(e=>dist(e,p)<=range(u)).sort((a,c)=>score(c)-score(a))[0]
  if(!t)return
  const total=[4,3,2,8,10,3][k]
  u.delay=Math.ceil(skills[k].delay*(u.acid?1.3:1))-1
  b.shots.push({from:{x:p.x,y:p.y-81},to:{x:t.x,y:t.y},k,target:t.id,total,ticks:total,power:power(u)})
 })
 if(!b.enemies.length&&b.spawn===line.length){
  b.phase=b.wave===waves.length?'won':'ready'
  b.gold+=18;b.shots=[]
 }
}
