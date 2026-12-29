import type {Farm} from './farm-state'
import type {FarmEvent} from './events'
import type {Item} from './catalog'
import type {Point} from './forage'
import {used,stat} from './inventory'
import {landing} from './paths'
import {hasMastery} from './mastery'
import {work} from './helpers'

export function collect(s:Farm,id:number,events?:FarmEvent[]){
 const i=s.drops.findIndex(o=>o.id===id)
 if(i<0)return ''
 if(used(s)>=stat(s,'store'))return 'Склад заполнен'
 const {item:k,x,y}=s.drops.splice(i,1)[0]
 events?.push({kind:'pickup',item:k,x,y})
 s.stock[k]=(s.stock[k]??0)+1
 s.gathered[k]=(s.gathered[k]??0)+1
 return ''
}
const rare={egg:'twins',milk:'nectar',wheat:'amber'} as const
export function drop(s:Farm,p:Point,item:keyof typeof rare,output:Item=item){
 s.drops.push({x:p.x,y:p.y,id:++s.id,item:output,expires:s.tick+220})
 if(++s.harvest%10===0){
  const spot=landing({...p,dir:p.x>50?1:-1},s.animals,s.drops)
  s.drops.push({...spot,id:++s.id,item:rare[item],expires:s.tick+220})
 }
}

// Sun-grown crops can mature before older rows. Keep insertion order on ties.
export function advanceHarvest(s:Farm){
 if(s.drops.length&&s.drops[0].expires<=s.tick)s.drops=s.drops.filter(o=>o.expires>s.tick)
 let ripe=false
 for(const p of s.wheat){
  if(p.ready>s.tick)continue
  if(p.ready===s.tick)drop(s,p,'wheat')
  ripe=true
 }
 if(ripe)s.wheat=s.wheat.filter(p=>p.ready>s.tick)
}
export function gatherHarvest(s:Farm,events?:FarmEvent[]){
 work(s,id=>collect(s,id,events))
 if(hasMastery(s,'store','b')&&s.tick%20===0&&s.drops.length)collect(s,s.drops[0].id,events)
}
