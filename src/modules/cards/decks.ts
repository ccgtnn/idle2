import {availableCards,copyLimit,deckLimit,validateDeck} from './collection'
import type {Card,CardId,Catalog,HeroStars} from './model'
import {pairedHero} from './archetypes'

export const bookLimit=12
export const nameLimit=36
export interface DeckDraft {id?:number;name:string;cards:CardId[];singleton:boolean}
export interface SavedDeck extends DeckDraft {id:number}
export interface DeckBook {version:1;revision:number;nextId:number;decks:SavedDeck[]}
export type DeckWrite={ok:true;book:DeckBook;id:number}|{ok:false;reason:string}
export type DeckPersistence='saved'|'conflict'|'unavailable'
export interface CustomBattleDeck {cards:readonly CardId[];seed:number}
export const emptyDeckBook=():DeckBook=>({version:1,revision:0,nextId:1,decks:[]})
export const freshDraft=(book:DeckBook):DeckDraft=>({name:'Колода '+book.nextId,cards:[],singleton:false})
const integer=(n:unknown,min:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<Number.MAX_SAFE_INTEGER-1
const nameOf=(v:unknown)=>typeof v==='string'?v.trim().slice(0,nameLimit):''
export const countCard=(ids:readonly CardId[],id:CardId)=>ids.filter(x=>x===id).length
const collectible=(c:Catalog,id:unknown):id is CardId=>typeof id==='string'&&Object.hasOwn(c,id)&&!!c[id].hero

// Loading is independent of roster: retain previously collected cards when stars change.
// A corrupt record is not silently substituted with a different playable deck.
export function normalizeDeckBook(c:Catalog,value:unknown):DeckBook{
 if(!value||typeof value!=='object')return emptyDeckBook()
 const v=value as Partial<DeckBook>
 if(v.version!==1||!integer(v.revision,0)||!integer(v.nextId,1)||!Array.isArray(v.decks))return emptyDeckBook()
 const decks:SavedDeck[]=[]
 for(const row of v.decks.slice(0,bookLimit)){
  if(!row||!integer(row.id,1)||decks.some(d=>d.id===row.id)||!nameOf(row.name)||!Array.isArray(row.cards)||row.cards.length>deckLimit||!row.cards.every(id=>collectible(c,id))||typeof row.singleton!=='boolean')continue
  if(row.cards.some(id=>countCard(row.cards,id)>copyLimit(c[id],row.singleton)))continue
  decks.push({id:row.id,name:nameOf(row.name),cards:[...row.cards],singleton:row.singleton})
 }
 const nextId=Math.max(v.nextId,...decks.map(d=>d.id+1))
 if(!integer(nextId,1))return emptyDeckBook()
 return {version:1,revision:v.revision,nextId,decks}
}

export function addDeckCard(c:Catalog,roster:readonly HeroStars[],draft:DeckDraft,id:CardId):DeckDraft{
 if(draft.cards.length>=deckLimit||!collectible(c,id)||countCard(draft.cards,id)>=copyLimit(c[id],draft.singleton))return draft
 if(!availableCards(c,roster).some(card=>card.id===id))return draft
 return {...draft,cards:[...draft.cards,id]}
}
export function removeDeckCard(draft:DeckDraft,id:CardId):DeckDraft{
 const i=draft.cards.lastIndexOf(id)
 return i<0?draft:{...draft,cards:draft.cards.filter((_,j)=>i!==j)}
}
// Soft mana-curve targets, not hard restrictions: short or themed collections
// can always fill all legal slots. Manual selections are never replaced.
export const fillCurve=[0,5,7,6,5,3,2,2] as const
export function fillDeck(c:Catalog,roster:readonly HeroStars[],draft:DeckDraft,preferred:readonly CardId[]):DeckDraft{
 const available=availableCards(c,roster).sort((a,b)=>a.id.localeCompare(b.id))
 const preferredIds=new Set(preferred),cards=[...draft.cards]
 const themes=new Set(draft.cards.flatMap(id=>Object.hasOwn(c,id)&&c[id].hero?[c[id].hero!]:[]))
 const partners=new Set([...themes].map(hero=>pairedHero(hero)).filter(Boolean))
 const capacity=Math.min(deckLimit,available.reduce((n,card)=>n+copyLimit(card,draft.singleton),0))
 while(cards.length<deckLimit){
  const stats=deckStats(c,cards)
  let best:Card|undefined,score=-Infinity
  for(const card of available){
   const copies=countCard(cards,card.id),bucket=Math.min(7,card.mana)
   if(copies>=copyLimit(card,draft.singleton))continue
   const target=fillCurve[bucket]*capacity/deckLimit
   const curve=Math.max(-2,Math.min(2,2*(target-stats.buckets[bucket])/Math.max(1,target)))
   // Prefer the selected heroine and her complementary archetype; then fill
   // curve and board presence. Small preference for the existing auto set.
   const theme=card.hero&&themes.has(card.hero)?1.7:card.hero&&partners.has(card.hero)?1.2:0
   const unit=card.type==='unit'?.85*Math.max(0,1-stats.types.unit/Math.max(1,capacity*.55)):0
   const weight=curve+theme+unit+(preferredIds.has(card.id)?.22:0)-copies*.35
   if(weight>score){score=weight;best=card}
  }
  if(!best)break
  cards.push(best.id)
 }
 return cards.length===draft.cards.length?draft:{...draft,cards}
}
export function writeDeck(c:Catalog,roster:readonly HeroStars[],book:DeckBook,draft:DeckDraft):DeckWrite{
 const name=nameOf(draft.name),old=draft.id===undefined?undefined:book.decks.find(d=>d.id===draft.id)
 if(!name)return {ok:false,reason:'Введите название колоды'}
 if(draft.id!==undefined&&!old)return {ok:false,reason:'Колода больше не существует'}
 if(!old&&book.decks.length>=bookLimit)return {ok:false,reason:'Не больше '+bookLimit+' колод'}
 if(draft.cards.length>deckLimit||draft.cards.some(id=>!collectible(c,id)))return {ok:false,reason:'Некорректный состав'}
 if(draft.cards.some(id=>countCard(draft.cards,id)>copyLimit(c[id],draft.singleton)))return {ok:false,reason:'Лимит копий'}
 const unlocked=new Set(availableCards(c,roster).map(c=>c.id))
 if(draft.cards.some(id=>!unlocked.has(id)&&countCard(draft.cards,id)>countCard(old?.cards??[],id)))return {ok:false,reason:'Карта не открыта'}
 const id=old?.id??book.nextId
 const saved:SavedDeck={id,name,cards:[...draft.cards],singleton:!!draft.singleton}
 const decks=old?book.decks.map(d=>d.id===id?saved:d):[...book.decks,saved]
 // Idempotent repeated save without edits; no unnecessary storage churn.
 if(old&&old.name===saved.name&&old.singleton===saved.singleton&&old.cards.join('|')===saved.cards.join('|'))return {ok:true,book,id}
 return {ok:true,id,book:{version:1,revision:book.revision+1,nextId:old?book.nextId:book.nextId+1,decks}}
}
export function deleteDeck(book:DeckBook,id:number):DeckBook{
 if(!book.decks.some(d=>d.id===id))return book
 return {...book,revision:book.revision+1,decks:book.decks.filter(d=>d.id!==id)}
}
export function deckProblem(c:Catalog,roster:readonly HeroStars[],ids:readonly CardId[]):string|null{
 return ids.length?validateDeck(c,roster,ids):'Добавьте карты'
}
export function battleDeck(c:Catalog,roster:readonly HeroStars[],custom:CustomBattleDeck):CardId[]{
 const problem=deckProblem(c,roster,custom.cards)
 if(problem)throw Error(problem)
 // Snapshot at battle creation. A saved draft never changes an in-progress battle.
 return [...custom.cards]
}
export function deckStats(c:Catalog,ids:readonly CardId[]){
 const buckets=Array<number>(8).fill(0),types={unit:0,spell:0,weapon:0,secret:0}
 let mana=0,legendary=0,known=0
 for(const id of ids){
  if(!Object.hasOwn(c,id))continue
  const card=c[id]
  buckets[Math.min(7,card.mana)]++;mana+=card.mana;types[card.type]++;known++
  if(card.rarity==='legendary')legendary++
 }
 return {buckets,types,legendary,total:known,average:known?mana/known:0,unique:new Set(ids).size===ids.length}
}
export function sortedDeckCards(c:Catalog,ids:readonly CardId[]):{card:Card;count:number}[]{
 return [...new Set(ids)].filter(id=>Object.hasOwn(c,id)).map(id=>({card:c[id],count:countCard(ids,id)}))
  .sort((a,b)=>a.card.mana-b.card.mana||a.card.name.localeCompare(b.card.name,'ru'))
}
