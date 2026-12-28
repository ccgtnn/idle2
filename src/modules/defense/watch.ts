import {start,pads,type Battle,type Hero} from './classic'
import {defenders} from './roster'
import {packGraph,unpackGraph,validBattle,validStage} from './checkpoint'
import {orders,copyLimit,passive,allies,createWorld,placeUnit,sellUnit,buyRank,rankPrice,canRank,radius,startWave,advance,honeyAim,bridaAim} from './engine'
export {defenders,passive}
export const watchWaves=orders.map(row=>Array.from(row,Number))
import {readMastery,type Mastery} from '../../core/forest-mastery'
export {readMastery,validateMastery,available,spare,points,learn,type Mastery} from '../../core/forest-mastery'
export function record(p:Mastery,run:Watch){
 const cleared=run.view.phase==='won'?30:run.view.phase==='ready'?run.view.wave:Math.max(0,run.view.wave-1)
 if(run.test||cleared<=p.best[run.mode])return false
 p.best[run.mode]=cleared
 return true
}
export type Recruit=Hero&{i:number}
type Post={i:number,l:number[],paid:number,last:number,shots:number,acid:number,wait:number,damage:number,repairAt?:number,goldAt?:number,cleanAt?:number,cleanTo?:number,trapAt?:number,trapX?:number,tailX?:number,bellX?:number,pollenX?:number,harpoonX?:number,sabreX?:number,sniperX?:number,pulseAt?:number,pulseX?:number,mirrorAt?:number,mirrorX?:number,daggerX?:number,markAt?:number,markX?:number}
type World=Omit<ReturnType<typeof createWorld>,'units'|'enemies'|'fx'|'phase'|'traps'|'lines'|'zones'>&{
 units:(Post|null)[],enemies:Battle['enemies'],fx:Battle['fx'],phase:Battle['phase'],
 lastLeak?:number,traps:{x:number,y:number}[],zones:{d:number,r:number,kind:string}[],lines:{x:number,y:number,tx?:number,ty?:number,age:number,color:string,r?:number}[]
}
// Use a separate render state so Vue and sprite timers never mutate simulation entities.
export class Watch{
 declare readonly team:Recruit[]
 declare readonly test:boolean
 declare readonly mode:0|1
 declare readonly stage:number
 declare readonly view:Battle
 declare readonly world:World
 constructor(team:Recruit[],progress:Mastery,mode:0|1=0,test=false,wave=1,stage=1,restored?:World){
  this.team=team;this.mode=mode;this.test=test;this.stage=stage
  if(!validStage(stage)||!Number.isInteger(wave)||wave<1||wave>30||(!test&&wave!==1))throw Error('Недоступная волна')
  this.world=restored??createWorld(team.map(h=>h.i),test,wave,readMastery(progress).ranks,mode,stage)
  this.world.team=team.map(h=>h.i)
  this.view=start(team,stage)
  this.sync()
 }
 checkpoint(){
  if(this.test)throw Error('Тестовый бой не сохраняется')
  return packGraph({version:1,stage:this.stage,mode:this.mode,world:this.world})
 }
 static resume(raw:string,team:Recruit[],stage:number){
  const {version,stage:s,mode,world:w}=unpackGraph(raw) as any
  if(version!==1||s!==stage||w?.stage!==stage||w.test!==false||w.level!==mode||(mode!==0&&mode!==1)||
   !validBattle(w,30)||w.wave<1||!Number.isSafeInteger(w.t)||w.t<0||!Number.isSafeInteger(w.clock)||w.clock<0||
   !Array.isArray(w.skill)||w.skill.length!==9||w.skill.some((n:any)=>!Number.isInteger(n)||n<0||n>3)||
   !Array.isArray(w.traps)||!Array.isArray(w.lines)||!Array.isArray(w.zones))throw Error('Некорректный снимок дозора')
  const counts=new Map<number,number>()
  for(const p of w.units){
   if(p===null)continue
   const h=team.find(h=>h.i===p.i)
   if(!h||!Array.isArray(p.l)||p.l.length!==2||p.l.some((n:any)=>!Number.isInteger(n)||n<0||n>5)||Math.min(...p.l)>2)
    throw Error('Изменилась коллекция или ветки')
   const count=(counts.get(p.i)??0)+1
   if(count>Math.min(h.copies,copyLimit(h.i)))throw Error('Изменилась коллекция')
   counts.set(p.i,count)
  }
  return new Watch(team,readMastery(),mode,false,1,stage,w)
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
 nearestAlly(pos:number,cycle=0){
  const p=this.world.units[pos]
  if(!p)return -1
  const team=allies(this.world,p)
  // Della selects the same capped set as setup(); Odetta buffs every eligible ally.
  // Alternate only the visual target, never the recipient of the actual buff.
  const count=Math.min(team.length,(p.i===54||p.i===56)?team.length:p.i===37?(p.l[0]>=5?10:p.l[0]>=3?3:2):p.i===46?[0,1,2,3,3,10][p.l[1]]:1)
  return count?this.world.units.indexOf(team[cycle%count]):-1
 }
 honeyAim(pos:number){
  const p=this.world.units[pos]
  return p?.i===16?honeyAim(this.world,p):undefined
 }
 bridaAim(pos:number){
  const p=this.world.units[pos]
  return p?.i===52?bridaAim(this.world,p):undefined
 }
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
