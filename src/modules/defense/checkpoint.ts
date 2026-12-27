// JSON-safe graph codec. Combat entities share references (poison sources,
// linked bugs, traps, Sets); ordinary JSON loses those relationships.
import {lastStage} from '../../core/territories'
import {start,type Battle,type Hero,pads} from './classic'

type Value=null|boolean|number|string|number[]
type Node={kind:'object'|'array'|'set',values:[string,Value][]|Value[]}
const limit=180000
export function packGraph(root:unknown){
 const seen=new Map<object,number>(),nodes:Node[]=[]
 function value(x:unknown):Value{
  if(x===undefined)return []
  if(x===null||typeof x==='string'||typeof x==='boolean')return x
  if(typeof x==='number'){
   if(!Number.isFinite(x))throw Error('Некорректное число в бою')
   return x
  }
  if(typeof x!=='object')throw Error('Некорректный объект боя')
  if(seen.has(x))return [seen.get(x)!]
  if(nodes.length>=limit)throw Error('Слишком большой снимок боя')
  const i=nodes.length,node:Node={kind:'object',values:[]}
  seen.set(x,i);nodes.push(node)
  if(Array.isArray(x)){node.kind='array';node.values=Array.from(x,value)}
  else if(x instanceof Set){node.kind='set';node.values=Array.from(x,value)}
  else node.values=Object.entries(x).map(([k,v])=>[k,value(v)])
  return [i]
 }
 return JSON.stringify({root:value(root),nodes})
}
export function unpackGraph(raw:string):unknown{
 if(raw.length>2_000_000)throw Error('Слишком большой снимок боя')
 const {root,nodes}=JSON.parse(raw)
 if(!Array.isArray(nodes)||nodes.length>limit)throw Error('Некорректный снимок')
 const objects:any[]=nodes.map((n:Node)=>{
  if(!Array.isArray(n?.values))throw Error('Некорректный снимок')
  if(n.kind==='array')return []
  if(n.kind==='set')return new Set()
  if(n.kind==='object')return {}
  throw Error('Некорректный снимок')
 })
 function value(v:any):any{
  if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v))return v
  if(Array.isArray(v)){
   if(!v.length)return undefined
   if(v.length===1&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<objects.length)return objects[v[0]]
  }
  throw Error('Некорректная ссылка')
 }
 nodes.forEach((n:Node,i:number)=>{
  const obj:any=objects[i]
  if(n.kind==='object'){
   for(const pair of n.values as [string,Value][]){
    if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||['__proto__','constructor','prototype'].includes(pair[0]))throw Error('Некорректное поле')
    obj[pair[0]]=value(pair[1])
   }
  }else if(n.kind==='array')for(const v of n.values as Value[])obj.push(value(v))
  else for(const v of n.values as Value[])obj.add(value(v))
 })
 return value(root)
}
export function validStage(stage:number){return Number.isInteger(stage)&&stage>=1&&stage<=lastStage}
export function validBattle(s:any,waves:number){
 const natural=(n:any)=>Number.isSafeInteger(n)&&n>=0
 return !!s&&natural(s.gold)&&natural(s.lives)&&s.lives<=20&&natural(s.wave)&&s.wave<=waves&&
  ['ready','fight','won','lost'].includes(s.phase)&&Array.isArray(s.units)&&s.units.length===pads.length&&
  Array.isArray(s.enemies)&&Array.isArray(s.fx)&&natural(s.spawn)
}
// Images are intentionally excluded from checkpoints. Use current collection.
export function saveClassic(b:Battle,stage:number){
 const {team,...state}=b
 const units=b.units.map(u=>u?{...u,hero:u.hero.id}:null)
 return packGraph({version:1,stage,state:{...state,units}})
}
export function resumeClassic(raw:string,team:Hero[],stage:number):Battle{
 const {version,stage:s,state}=unpackGraph(raw) as any
 if(version!==1||s!==stage||!validBattle(state,15)||!Array.isArray(state.shots))throw Error('Некорректный снимок боя')
 const b=start(team,stage)
 if(state.strength!==b.strength)throw Error('Изменился баланс боя')
 const copies=new Map<string,number>()
 const units=state.units.map((u:any)=>{
  if(u===null)return null
  const hero=team.find(h=>h.id===u.hero)
  if(!hero||!Number.isInteger(u.level)||u.level<1||u.level>hero.stars)throw Error('Изменилась коллекция')
  const count=(copies.get(hero.id)??0)+1
  if(count>hero.copies)throw Error('Изменилась коллекция')
  copies.set(hero.id,count)
  return {...u,hero}
 })
 return {...b,...state,units,team}
}
