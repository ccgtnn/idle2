import type {Battle,CardId} from './model'
import {shuffleDeck} from './random'
export const openingSize=3
/** The replacement pool excludes cards currently on the player's hand. */
export const openingLimit=(b:Battle)=>b.opening?Math.min(b.sides[0].hand.length,b.sides[0].deck.length):0
export function openingProblem(b:Battle,uids:readonly number[]):string|null{
 if(!b.opening)return 'Стартовая рука уже выбрана'
 if(!Array.isArray(uids)||new Set(uids).size!==uids.length||uids.some(uid=>!Number.isSafeInteger(uid)||!b.sides[0].hand.some(h=>h.uid===uid)))return 'Выберите карты из стартовой руки'
 if(uids.length>openingLimit(b))return 'В колоде недостаточно карт для замены'
 return null
}
/** Internal mutation of a validated, freshly cloned battle. Never returns cards before replacements. */
export function replaceOpening(b:Battle,uids:readonly number[]):void{
 const f=b.sides[0],selected=new Set(uids),returned:CardId[]=[]
 // Stable slot order makes the same set of selected UIDs deterministic.
 f.hand=f.hand.map(h=>{
  if(!selected.has(h.uid))return h
  returned.push(h.card)
  return {uid:b.nextId++,card:f.deck.shift()!}
 })
 if(returned.length){f.deck.push(...returned);shuffleDeck(b,f.deck)}
 delete b.opening
}
