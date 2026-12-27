import {start,pads,type Battle,type Hero} from './classic'
import {defenders} from './roster'
import {orders,copyLimit,passive,createWorld,placeUnit,sellUnit,buyRank,rankPrice,canRank,radius,startWave,advance} from './engine'
export {defenders,passive}
export const watchWaves=orders.map(row=>Array.from(row,Number))
export type Mastery={best:number[],ranks:number[]}
export const points=(p:Mastery)=>Math.floor(p.best[0]/2)+Math.floor(p.best[1]/10)
export const spare=(p:Mastery)=>points(p)-p.ranks.reduce((x,y)=>x+y,0)
export const available=(p:Mastery,i:number)=>i%3===0||p.ranks[i-1]>=2
export function readMastery(raw?:Partial<Mastery>|null):Mastery{
 const p={best:[0,0],ranks:Array<number>(9).fill(0)}
 if(!Array.isArray(raw?.best)||raw.best.length!==2||!raw.best.every(n=>Number.isInteger(n)&&n>=0&&n<=30))return p
 p.best=raw.best.slice()
 if(Array.isArray(raw.ranks)&&raw.ranks.length===9){
  const q={best:p.best,ranks:raw.ranks.slice()}
  if(q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=3&&(!n||available(q,i)))&&spare(q)>=0)return q
 }
 return p
}
export function learn(p:Mastery,i:number){
 if(!available(p,i)||spare(p)<=0||!(p.ranks[i]<3))return false
 p.ranks[i]++
 return true
}
export function record(p:Mastery,run:Watch){
 const cleared=run.view.phase==='won'?30:run.view.phase==='ready'?run.view.wave:0
 if(run.test||cleared<=p.best[run.mode])return false
 p.best[run.mode]=cleared
 return true
}
export type Recruit=Hero&{i:number}
type Post={i:number,l:number[],paid:number,last:number,shots:number,acid:number,wait:number,damage:number}
type World=Omit<ReturnType<typeof createWorld>,'units'|'enemies'|'fx'|'phase'|'traps'|'lines'>&{
 units:(Post|null)[],enemies:Battle['enemies'],fx:Battle['fx'],phase:Battle['phase'],
 traps:{x:number,y:number}[],lines:{x:number,y:number,tx?:number,ty?:number,age:number,color:string,r?:number}[]
}
// Use a separate render state so Vue and sprite timers never mutate simulation entities.
export class Watch{
 declare readonly team:Recruit[]
 declare readonly test:boolean
 declare readonly mode:0|1
 declare readonly view:Battle
 declare readonly world:World
 constructor(team:Recruit[],progress:Mastery,mode:0|1=0,test=false,wave=1){
  this.team=team;this.mode=mode;this.test=test
  if(!Number.isInteger(wave)||wave<1||wave>30||(!test&&wave!==1))throw Error('Недоступная волна')
  this.world=createWorld(team.map(h=>h.i),test,wave,readMastery(progress).ranks,mode)
  this.view=start(team)
  this.sync()
 }
 free(h:Recruit){
  return Math.min(h.copies,copyLimit(h.i))-this.world.units.filter(p=>p?.i===h.i).length
 }
 canStart(){return this.world.units.some(p=>p&&!passive(p.i))}
 place(pos:number,id:number){
  const h=this.team.find(h=>h.i===id)
  if(!h||this.free(h)<1||!placeUnit(this.world,pos,id))return false
  this.sync()
  return true
 }
 cost(p:Post,path:number){return canRank(p,path)?rankPrice(p,path):0}
 range(i:number,p?:Post|null){return Math.round(radius(p??{i,l:[0,0],skill:this.world.skill}))}
 improve(pos:number,path:number){
  if((path!==0&&path!==1)||!buyRank(this.world,pos,path))return false
  this.sync()
  return true
 }
 refund(p:Post){return Math.floor(p.paid*[.7,.75,.8,.85][this.world.skill[1]])}
 sell(pos:number){sellUnit(this.world,pos);this.sync()}
 launch(){const started=startWave(this.world);this.sync();return started}
 step(){advance(this.world);this.sync(true)}
 private sync(tick=false){
  const w=this.world,b=this.view
  b.gold=w.gold;b.lives=w.lives;b.phase=w.phase;b.spawn=w.spawn;b.tick=w.t
  b.wave=w.wave-Number(w.phase==='ready')
  b.enemies=w.enemies;b.fx=w.fx
  if(tick)b.shots=b.shots.filter(s=>--s.ticks>0)
  for(const [i,p] of w.units.entries()){
   if(!p){b.units[i]=null;continue}
   const h=this.team.find(h=>h.i===p.i)!
   const u=b.units[i]??={hero:h,level:1,spent:0,delay:0,acid:0,priority:0}
   u.level=1+p.l[0]+p.l[1];u.spent=p.paid;u.delay=Math.ceil(p.wait);u.acid=p.acid;u.watchRadius=radius(p)
   if(!tick||h.skill<0)continue
   const from={x:pads[i].x,y:pads[i].y-81}
   const line=w.lines.find(l=>!l.age&&l.x===from.x&&l.y===from.y+31&&l.tx!==undefined)
   if(line||p.last===w.t){
    const to=line?{x:line.tx!,y:line.ty!}:w.traps.at(-1)??w.enemies[0]
    if(to)b.shots.push({k:h.skill,from,to:{x:to.x,y:to.y},target:0,ticks:6,total:6,power:0})
   }
  }
 }
}
