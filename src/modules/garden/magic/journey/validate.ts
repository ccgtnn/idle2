import {offset,size} from '../experiments/catalog'
import type {Grove,Plant} from '../model'
import {turnLimit} from '../trial/battle'
import {branches,legalFoe,progress} from './route'
const exact=(x:object,fields:string)=>!!x&&Object.keys(x).sort().join(' ')===fields
export function validJourney(s:Grove,level:number,plant:(p:Plant)=>boolean,spent:number[]){
 const j=s.journey
 if(!exact(j,'best rare run')||![j.best,j.rare].every(a=>Array.isArray(a)&&a.length===branches.length))return false
 for(const [k,score] of j.best.entries()){
  if(!Number.isInteger(score)||score!==0&&(score<3||score>3*turnLimit)||typeof j.rare[k]!=='boolean'||
    j.rare[k]&&(!score||!s.caught[branches[k].wing]))return false
 }
 const r=j.run
 if(r===null)return true
 if(!exact(r,'crew legs')||!Array.isArray(r.crew)||r.crew.length!==3||!Array.isArray(r.legs)||
   r.legs.length<1||r.legs.length>3)return false
 // Plants only evolve forward. A stored participant can now be in the nursery or more advanced.
 const live=[...s.beds,...s.stock]
 if(r.crew.some((p,role)=>!p||!plant(p)||p.role!==role||!s.known[p.id]))return false
 // Two plants of the same form can learn different sets. Match each snapshot to a distinct plant.
 const matches=r.crew.map(p=>live.flatMap((x,i)=>x&&
   (x.id===p.id||p.id%4===0&&Math.floor(x.id/4)===p.id/4)&&
   (!p.path||p.path===x.path)&&(!p.bloom||p.bloom===x.bloom)&&(!p.gift||p.gift===x.gift)&&
   (!p.care||x.care&&p.care.xp.every((v,k)=>v<=x.care!.xp[k])&&p.care.used.every((v,k)=>v<=x.care!.used[k]))&&
   (!p.mutation||p.mutation===x.mutation)&&(p.learned??[]).every(id=>x.learned?.includes(id))?[i]:[]))
 if(!matches[0].some(i=>matches[1].some(j=>j!==i&&matches[2].some(k=>k!==i&&k!==j))))return false
 let used=false
 for(const [i,l] of r.legs.entries()){
  if(!exact(l,'actions foe rest slot')||!legalFoe(i,l.foe)||!Array.isArray(l.actions)||l.actions.length>turnLimit||
   (i===0?l.rest!==-1||l.slot!==-1:![0,1].includes(l.rest)))return false
  if(l.slot!==-1){
   if(used||!Number.isInteger(l.slot)||l.slot<0||l.slot>=offset+size||l.slot%5>level)return false
   used=true
   if(l.slot<offset)spent[Math.floor(l.slot/5)]++
   else if(s.experiments.stock[l.slot-offset]>=s.experiments.made[l.slot-offset])return false
  }
 }
 return !!progress(r)
}
