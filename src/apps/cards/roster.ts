import {pool,type Hero} from '../../core/cast'
type Book=Partial<Record<Hero,{stars:number}>>
export type RosterEntry={id:Hero;stars:number}
// Only public collection inputs leave the main app, never the save or wallet.
export function rosterFromBook(book:Book|undefined):RosterEntry[]{
 return Object.entries(book??{}).flatMap(([id,p])=>Object.hasOwn(pool,id)&&p&&Number.isInteger(p.stars)&&p.stars>=1?[{id:id as Hero,stars:p.stars}]:[])
}
export function cardsHref(book:Book|undefined):string{
 return './cards.html#roster='+encodeURIComponent(JSON.stringify(rosterFromBook(book)))
}
export function parseRoster(fragment:string):RosterEntry[]|undefined{
 if(!fragment.startsWith('#roster='))return undefined
 try{
  const value:unknown=JSON.parse(decodeURIComponent(fragment.slice(8)))
  if(!Array.isArray(value)||value.length>200)return []
  return value.flatMap((entry:unknown)=>{
   if(!entry||typeof entry!=='object')return []
   const {id,stars}=entry as Partial<RosterEntry>
   if(typeof id!=='string'||!Object.hasOwn(pool,id)||typeof stars!=='number'||!Number.isInteger(stars)||stars<1)return []
   return [{id,stars}]
  })
 }catch{return []}
}
