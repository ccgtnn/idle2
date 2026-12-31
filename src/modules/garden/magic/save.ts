import {validBait} from './studies/bait'
import {validReports} from './studies/rules'
import {freshReports} from './studies/catalog'
import {freshExperiments} from './experiments/catalog'
import {validExperiments} from './experiments/rules'
import {freshSky,skies,skyWing} from './sky/catalog'
import {validSky} from './sky/rules'
import {validCare} from './care/rules'
import {newNet} from './net/flight'
import {validNet} from './net/rules'
import {validArts,artFor} from './wings/catalog'
import {validJourney} from './journey/validate'
import {newJourney} from './journey/route'
import {validSeals} from './trial/seals'
import {legend,legends,newHunts} from './legends'
import {trail,legal} from './trails'
import {rare,wingNames,compatible} from './rare'
import {limit,maxClock,open} from './catalog'
import {capacity,visitors} from './traps'
import {guardians,lessons} from './journal'
import {research,places,room} from './lab'
import {secret,unlocked} from './secrets'
import {options} from './evolution'
import {newJournal,type Grove,type Plant} from './state'
export const key='idle2.fellaria.alchemy.v1'
const int=(x:number,a=0,b=limit)=>Number.isSafeInteger(x)&&x>=a&&x<=b
const keys=(o:object,names:string)=>o&&typeof o==='object'&&!Array.isArray(o)&&
 Object.keys(o).sort().join(' ')===names.split(' ').sort().join(' ')
const counts=(a:number[],n:number)=>Array.isArray(a)&&a.length===n&&a.every(v=>int(v))
const flags=(a:boolean[],n:number)=>Array.isArray(a)&&a.length===n&&a.every(v=>typeof v==='boolean')
const time=(n:number)=>int(n,0,maxClock+30000)
function validPlant(s:Grove,p:Plant){
 if(!validArts(p))return false
 const assigned=Object.hasOwn(p,'role')
 if(assigned&&!int(p.role!,0,2))return false
 const mutated=Object.hasOwn(p,'mutation')
 if(mutated&&!int(p.mutation!,1,4))return false
 const reserved=Object.hasOwn(p,'reserve')
 if(reserved&&(!mutated||p.gift!==1||p.reserve!==true))return false
 const fields='id bloom gift path next stored tonic charges'+(reserved?' reserve':'')+(p.care?' care':'')+(mutated?' mutation':'')+(assigned?' role':'')+(p.learned?' learned skill':'')
 return (keys(p,fields)||keys(p,fields+' hold')&&p.gift===2&&int(p.hold!,1,places-1)&&p.stored<=19)&&
  int(p.id,0,23)&&int(p.path,0,p.id%4?2:0)&&
  int(p.gift,0,p.bloom?2:0)&&(p.bloom===0||p.path>0&&options(p).some(x=>x.id===p.bloom))&&
  (time(p.next)||mutated&&int(p.next,0,Math.min(s.clock,maxClock)+90000))&&int(p.stored,0,23)&&int(p.charges,0,7)&&int(p.tonic,-1,10)&&(p.charges>0)===(p.tonic>=0)&&validCare(s,p)
}
function valid(s:Grove){
 const plant=(p:Plant)=>validPlant(s,p)
 if(!keys(s,'version experiments sky net journey seals hunts journal clock size beds stock supply materials wings cages known caught brews twins bottles job queue watered')||
 s.version!==17||!int(s.clock,0,maxClock)||![8,12,16].includes(s.size)||!int(s.supply)||!int(s.watered)||
 !counts(s.materials,6)||!counts(s.wings,wingNames.length)||!counts(s.twins,11)||!counts(s.brews,11)||!counts(s.bottles,55)||
 !flags(s.known,24)||!flags(s.caught,wingNames.length)||!validNet(s))return false
 if(!Array.isArray(s.beds)||s.beds.length!==16||!s.beds.every((p,i)=>p===null||open(s.size,i)&&plant(p)&&s.known[p.id])||
 !Array.isArray(s.stock)||s.stock.length>48||!s.stock.every(p=>plant(p)&&s.known[p.id]))return false
 if(!Array.isArray(s.cages)||s.cages.length!==2||!s.cages.every((c,i)=>
  keys(c,'level target next cursor catches'+(c.bait===undefined?'':' bait'))&&validBait(s,i)&&int(c.level,1,3)&&int(c.cursor,0,2519)&&int(c.next,0,maxClock+32000)&&
  (c.target===-1||visitors(s,i).includes(c.target))&&Array.isArray(c.catches)&&c.catches.length<=capacity(c)&&
  c.catches.every(e=>!legend(e)&&!skyWing(e)&&int(e,0,wingNames.length-1)&&s.caught[e])&&
  (c.next===0)===(c.catches.length===capacity(c)||c.bait===undefined&&!visitors(s,i).length)))return false
 const j=s.journal
 if(!keys(j,'step focus found active')||!int(j.step,0,lessons.length)||!int(j.focus,0,guardians.length-1)||
  !flags(j.found,guardians.length)||!int(j.active,-1,guardians.length-1)||
  lessons.slice(0,j.step).some(q=>!q.done(s))||
  j.found.some((v,i)=>v&&(j.step!==lessons.length||!s.brews[guardians[i].potion]))||
  (j.active===-1?j.found.some(Boolean):!j.found[j.active]))return false
 const {level}=research(s)
 const plants=[...s.beds,...s.stock]
 const roles=plants.flatMap(p=>p?.role===undefined?[]:[p.role])
 if(roles.length&&(roles.length!==3||new Set(roles).size!==3))return false
 let mixtures=0
 const spent=s.brews.map(()=>0)
 for(const p of plants){
  if(!p)continue
  p.care?.used.forEach((v,id)=>{spent[id]+=v;mixtures+=v})
  for(const id of p.learned??[]){
   const a=artFor(id)!
   if(!s.journey.best[a.trail]||id%2===0&&!s.journey.rare[a.trail])return false
   spent[a.recipe]++
  }
  if(p.bloom)spent[p.bloom]++
  if(p.mutation){
   if(!unlocked(s,p,p.mutation))return false
   for(const id of secret(p.mutation)!.vials)spent[id]++
  }
 }
 if(mixtures>s.watered)return false
 const f=s.job
 if(f!==null&&!(keys(f,'id grade amount ready')&&int(f.amount,1,2)&&int(f.id,0,10)&&f.grade===level&&time(f.ready)&&
  (f.amount===1||s.caught.some((v,k)=>v&&compatible(k,f.id)))))return false
 if(!Array.isArray(s.queue)||s.queue.length>=places||(!f&&s.queue.length))return false
 const holds=plants.filter(p=>p?.hold)
 for(const order of s.queue){
  if(!keys(order,'id wing')||!int(order.id,0,10)||!int(order.wing,1-places,wingNames.length-1))return false
  const {id,wing}=order
  if(wing<0){
   const index=holds.findIndex(p=>p?.hold===-wing&&p.bloom===id)
   if(index<0||s.queue.filter(x=>x.wing===wing).length!==1)return false
   holds.splice(index,1)
  }else if(!s.caught[wing]||wing!==id&&!compatible(wing,id))return false
 }
 if(!Array.isArray(s.hunts)||s.hunts.length!==legends.length)return false
 for(const [k,x] of legends.entries()){
  const h=s.hunts[k]
  if(!keys(h,'wins path')||!int(h.wins)||!legal(trail(k,h.wins),h.path))return false
  if(s.caught[x.id]!==!!h.wins||s.wings[x.id]+s.queue.filter(o=>o.wing===x.id).length>h.wins)return false
  if(h.wins&&(!plants.some(p=>p?.mutation===x.host)||!s.brews[x.bait]))return false
  spent[x.bait]+=h.wins
 }
 if(!validExperiments(s,level)||!validSky(s))return false
 if(!validJourney(s,level,plant,spent)||!validReports(s))return false
 if(s.bottles.some((n,k)=>n>0&&k%5>level)||s.brews.some((n,i)=>
  s.bottles.slice(i*5,i*5+5).reduce((x,y)=>x+y,0)+spent[i]>n+s.twins[i]||s.twins[i]>n))return false
 return !holds.length&&room(s,s.queue)&&validSeals(s,level)
}
export function restore(raw:string):Grove|null{
 if(raw.length>100000)return null
 try{
  const s=JSON.parse(raw)
  if(s?.version===1&&!Object.hasOwn(s,'journal')){
   s.version=2
   s.journal=newJournal()
  }
  if(s?.version===2||s?.version===3){
   if(!Array.isArray(s.beds)||!Array.isArray(s.stock))return null
   for(const p of [...s.beds,...s.stock]){
    if(p===null)continue
    if(!keys(p,s.version===2?'id path next stored tonic charges':'id hybrid path next stored tonic charges'))return null
    p.bloom=s.version===2?0:p.hybrid
    delete p.hybrid
   }
   s.version=4
  }
  if(s?.version===4){
   if(!Array.isArray(s.beds)||!Array.isArray(s.stock)||Object.hasOwn(s,'twins')||!counts(s.wings,11)||!flags(s.caught,11))return null
   for(const p of [...s.beds,...s.stock]){
    if(p===null)continue
    if(!keys(p,'id bloom path next stored tonic charges'))return null
    p.gift=0
   }
   if(s.job!==null){
    if(!keys(s.job,'id grade ready'))return null
    s.job.amount=1
   }
   s.wings.push(...Array(rare.length).fill(0))
   s.caught.push(...Array(rare.length).fill(false))
   s.twins=Array(11).fill(0)
   s.version=5
  }
  if(s?.version===5&&!Object.hasOwn(s,'queue')){
   s.queue=[]
   s.version=6
  }
  if(s?.version===6){
   if(!Array.isArray(s.beds)||!Array.isArray(s.stock)||[...s.beds,...s.stock].some(p=>p&&Object.hasOwn(p,'mutation')))return null
   s.version=7
  }
  if(s?.version===7){
   if(Object.hasOwn(s,'hunts')||!counts(s.wings,17)||!flags(s.caught,17))return null
   s.hunts=newHunts()
   for(const _ of legends){s.wings.push(0);s.caught.push(false)}
   s.version=8
  }
  if(s?.version===8&&!Object.hasOwn(s,'seals')){
   s.seals=Array(8).fill(-1)
   s.version=9
  }
  if(s?.version===9){
   if(!Array.isArray(s.seals)||s.seals.length!==8||!Array.isArray(s.beds)||!Array.isArray(s.stock)||
    [...s.beds,...s.stock].some(p=>p&&Object.hasOwn(p,'role')))return null
   s.seals.push(-1,-1)
   s.version=10
  }
  if(s?.version===10&&!Object.hasOwn(s,'journey')){
   s.journey=newJourney()
   s.version=11
  }
  if(s?.version===11){
   const members=[...s.beds,...s.stock,...(s.journey.run?.crew??[])]
   if(members.some(p=>p&&(Object.hasOwn(p,'skill')||Object.hasOwn(p,'learned'))))return null
   s.version=12
  }
  if(s?.version===12&&!Object.hasOwn(s,'net')){
   s.net=newNet()
   s.version=13
  }
  if(s?.version===13){
   const members=[...s.beds,...s.stock,...(s.journey.run?.crew??[])]
   if(members.some(p=>p&&Object.hasOwn(p,'care')))return null
   s.version=14
  }
  if(s?.version===14&&!Object.hasOwn(s,'sky')){
   if(!counts(s.wings,21)||!flags(s.caught,21))return null
   for(const _ of skies){s.wings.push(0);s.caught.push(false)}
   s.sky=freshSky()
   s.version=15
  }
  if(s?.version===15&&!Object.hasOwn(s,'experiments')){s.experiments=freshExperiments();s.version=17}
  if(s?.version===16&&keys(s.experiments,'made stock')){
   s.experiments.reports=freshReports()
   s.version=17
  }
  return valid(s)?s:null
 }catch{return null}
}
