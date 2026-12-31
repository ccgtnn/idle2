import {eye} from '../secrets'
import {resources,sum} from '../catalog'
import {wingNames} from '../rare'
import {linked,linkSeconds,previewChain,stepFor,type Step} from './rules'
import {lessons,practiceGarden} from './practice'
import type {Grove} from '../model'

export function evaluate(k:number,s:Grove,steps:Step[]){
 const lesson=lessons[k]
 if(!lesson||steps.length>lesson.moves)return null
 const plan=previewChain(s,steps)
 if(!plan)return null
 const {result,saved}=plan
 const score=sum(saved)/(2*linkSeconds)
 const goals=[{name:'Связи',got:score,need:lesson.moves-1}]
 if(lesson.brews)goals.push({name:'Варки',got:sum(result.brews)-sum(s.brews),need:lesson.brews})
 for(const wing of lesson.wings??[]){
  const got=result.cages[0].catches.slice(s.cages[0].catches.length).filter(v=>v===wing).length
  goals.push({name:wingNames[wing],got,need:1})
 }
 for(const [item,need] of lesson.materials??[])goals.push({name:resources[item],got:result.materials[item]-s.materials[item],need})
 return {result,saved,score,goals,won:goals.every(g=>g.got>=g.need)}
}

// All boards require an unbroken path. Only try adjacent continuations, at most
// four actions deep. A hint never changes the player's current step list.
function complete(k:number,s:Grove,path:Step[]):Step[]|null{
 const state=evaluate(k,s,path)
 if(!state||state.score<path.length-1)return null
 if(state.won)return path
 const lesson=lessons[k]
 if(path.length>=lesson.moves)return null
 const prev=path.at(-1)
 for(const [i,p] of state.result.beds.entries()){
  if(!p||path.some(v=>v.i===i)||prev&&!linked(s,prev.i,i))continue
  const choices=p.mutation===eye?lesson.materials?.map(([r])=>r):undefined
  for(const item of choices??[0]){
   const next=stepFor(state.result,i,item)
   if(!next)continue
   const answer=complete(k,s,[...path,next])
   if(answer)return answer
  }
 }
 return null
}
export function hint(k:number,s:Grove,path:Step[]){
 for(let n=path.length;n>=0;n--){
  const answer=complete(k,s,path.slice(0,n))
  if(answer)return {undo:path.length-n,step:answer[n]}
 }
 return null
}
export const encode=(steps:Step[])=>JSON.stringify(steps.map(({i,item})=>[i,item]))
// Replay moves, never trust a saved score, outcome or translated description.
export function decode(k:number,raw:string|null){
 if(!raw||raw.length>128||!lessons[k])return null
 try{
  const moves:unknown=JSON.parse(raw)
  if(!Array.isArray(moves)||moves.length!==lessons[k].moves)return null
  const s=practiceGarden(k),steps:Step[]=[]
  for(const row of moves){
   if(!Array.isArray(row)||row.length!==2||!row.every(Number.isInteger)||!resources[row[1]])return null
   const state=previewChain(s,steps)
   const step=state&&stepFor(state.result,row[0],row[1])
   if(!step)return null
   steps.push(step)
  }
  return evaluate(k,s,steps)?.won?steps:null
 }catch{return null}
}
