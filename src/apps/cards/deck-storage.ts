import {catalog,emptyDeckBook,normalizeDeckBook,type DeckBook,type DeckPersistence} from '../../modules/cards/index'
type Store=Pick<Storage,'getItem'|'setItem'>
export const deckKey=(demo:boolean)=>'idle2.cards.'+(demo?'preview':'game')+'.decks.v1'
export function loadDecks(store:Store,key:string):DeckBook{
 try{return normalizeDeckBook(catalog,JSON.parse(store.getItem(key)??'null'))}catch{return emptyDeckBook()}
}
export function persistDecks(store:Store,key:string,book:DeckBook,expectedRevision:number):DeckPersistence{
 try{
  const existing=normalizeDeckBook(catalog,JSON.parse(store.getItem(key)??'null'))
  if(existing.revision!==expectedRevision)return 'conflict'
  // Do not overwrite a different revision; caller owns the current session snapshot.
  store.setItem(key,JSON.stringify(book))
  return 'saved'
 }catch{return 'unavailable'}
}
