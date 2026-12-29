import {pool,castIds,factions,ranks,type Hero} from './cast'
export {factions,ranks}
type Rank=typeof ranks[number]
type Faction=typeof factions[number]
type Row=readonly [number,string,string,string,Faction,Rank]
type Entry={number:number,name:string,file:string,gameId?:Hero}
type Manifest={images:Entry[],faction:string}
const catalogs=import.meta.glob<Manifest>('../../art/{ssr,sr,r}/*/manifest.json',{eager:true,import:'default'})
const images=import.meta.glob<string>('../../art/{ssr,sr,r}/*/*.webp',{query:'?url',eager:true,import:'default'})
export function catalog(rows:Row[]){
 const cards=rows.map(([number,name,kind,role,faction,rank])=>({
  key:rank+':'+number,number,name,kind,role,faction,rank
 }))
 if(new Set(cards.map(c=>c.key)).size!==cards.length)throw Error('Повтор номера в альбоме')
 return cards
}
const cards=castIds.map(id=>{
 const c=pool[id]
 return {...c,key:c.rank+':'+c.number,id}
})
const cardsByKey=new Map(cards.map(c=>[c.key,c]))
const art=new Map<string,{src:string,photoPath:string}>()
for(const [path,group] of Object.entries(catalogs)){
 const rank=path.split('/').at(-3)?.toUpperCase()
 for(const item of group.images){
  const key=rank+':'+item.number
  const card=cardsByKey.get(key)
  const src=images[path.replace('manifest.json',item.file)]
  if(!src||art.has(key)||!card||(item.gameId&&item.gameId!==card.id)||group.faction!==card.faction||card.name!==item.name)
   throw Error('Некорректная иллюстрация '+key)
  art.set(key,{src,photoPath:path.split('/').slice(-3,-1).join('/')+'/'+item.file})
 }
}
export const album=cards.map(c=>{
 const entry=art.get(c.key)
 if(!entry)throw Error('Нет портрета '+c.key)
 return {...c,...entry}
})
const portraits=new Map(album.map(c=>[c.id,c.src]))
export const portrait=(id:Hero)=>portraits.get(id)!
