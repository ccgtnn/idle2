import {describe,expect,it} from 'vitest'
import {catalog,previewRoster,emptyDeckBook,normalizeDeckBook,freshDraft,addDeckCard,removeDeckCard,writeDeck,deleteDeck,deckProblem,battleDeck,deckStats,fillDeck,copyLimit,deckLimit,bookLimit,training,trainingDeck,campaignBattle,emptyCampaign,validateDeck,startBattle,type DeckBook,type DeckDraft,type DeckWrite,type Battle} from '../src/modules/cards/index'
import {deckKey,loadDecks,persistDecks} from '../src/apps/cards/deck-storage'
const names=['ice-bead','flame-arrow','frost-fox','ssr46']
const make=(cards:string[]=names,singleton=false):DeckDraft=>({name:'  Лёд и огонь  ',cards:[...cards],singleton})
const ok=(r:DeckWrite)=>{expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);return r}
const playerCards=(b:Battle)=>[...b.sides[0].hand.map(h=>h.card),...b.sides[0].deck]
const enemyCards=(b:Battle)=>[...b.sides[1].hand.map(h=>h.card),...b.sides[1].deck]
describe('Deck editor and validation',()=>{
 it('adds and removes only unlocked collectible cards with the correct copy limits',()=>{
  let d=make([])
  for(let i=0;i<4;i++)d=addDeckCard(catalog,previewRoster,d,'ice-bead')
  expect(d.cards).toEqual(['ice-bead','ice-bead'])
  for(let i=0;i<3;i++)d=addDeckCard(catalog,previewRoster,d,'ssr46')
  expect(d.cards).toEqual(['ice-bead','ice-bead','ssr46'])
  for(const id of ['frost-lord','cultist','ice-elemental','unknown','constructor'])expect(addDeckCard(catalog,previewRoster,d,id)).toBe(d)
  expect(removeDeckCard(d,'ice-bead').cards).toEqual(['ice-bead','ssr46'])
  expect(removeDeckCard(d,'unknown')).toBe(d)
  expect(copyLimit(catalog.ssr46)).toBe(1);expect(copyLimit(catalog['ice-bead'])).toBe(2)
 })
 it('singleton mode prevents repeated cards, including autofill',()=>{
  const d=addDeckCard(catalog,previewRoster,make(['ice-bead'],true),'ice-bead')
  expect(d.cards).toEqual(['ice-bead'])
  const full=fillDeck(catalog,previewRoster,d,trainingDeck(previewRoster,'ssr23'))
  expect(full.cards).toHaveLength(deckLimit);expect(new Set(full.cards).size).toBe(deckLimit)
  expect(full.cards[0]).toBe('ice-bead')
  expect(validateDeck(catalog,previewRoster,full.cards)).toBeNull()
 })
 it('autofill preserves manually chosen cards, and never manufactures a card for a short roster',()=>{
  const small=[{id:'ssr46',stars:1}] as const
  const d=fillDeck(catalog,small,make(['ssr46']),['cultist','frost-lord','ice-bead','ice-bead','ice-bead'])
  expect(d.cards).toEqual(['ssr46','ice-bead','ice-bead'])
  const full=fillDeck(catalog,previewRoster,make(['ice-bead']),trainingDeck(previewRoster,'ssr44'))
  expect(full.cards).toHaveLength(30);expect(full.cards[0]).toBe('ice-bead')
  expect(addDeckCard(catalog,previewRoster,full,'life-seed')).toBe(full)
  expect(validateDeck(catalog,previewRoster,[...full.cards,'life-seed'])).toBe('Не больше 30 карт')
 })
 it('saves new, renamed, and empty drafts without changing existing snapshots',()=>{
  const start=emptyDeckBook(),first=ok(writeDeck(catalog,previewRoster,start,make()))
  expect(start).toEqual(emptyDeckBook())
  expect(first.book).toMatchObject({nextId:2,revision:1,decks:[{id:1,name:'Лёд и огонь',cards:names}]})
  const second=ok(writeDeck(catalog,previewRoster,first.book,freshDraft(first.book)))
  expect(second.book.decks[1].cards).toEqual([])
  expect(deckProblem(catalog,previewRoster,[])).toBe('Добавьте карты')
  const edited=ok(writeDeck(catalog,previewRoster,second.book,{...first.book.decks[0],name:'Ледяная буря'}))
  expect(edited.book.decks.map(d=>d.name)).toEqual(['Ледяная буря','Колода 2'])
  expect(first.book.decks[0].name).toBe('Лёд и огонь')
  expect(ok(writeDeck(catalog,previewRoster,edited.book,edited.book.decks[0])).book).toBe(edited.book)
 })
 it('rejects invalid save requests and empty battle decks',()=>{
  for(const d of [
   {...make(),name:'   '},make(Array(31).fill('ice-bead')),make(['ssr46','ssr46']),make(['ice-bead','ice-bead'],true),make(['cultist']),make(['frost-lord']),{...make(),id:99}
  ])expect(writeDeck(catalog,previewRoster,emptyDeckBook(),d).ok).toBe(false)
  expect(()=>battleDeck(catalog,previewRoster,{cards:[],seed:1})).toThrow('Добавьте карты')
 })
 it('keeps locked cards across roster changes, blocks play, permits removal but no new locked copies',()=>{
  const b=ok(writeDeck(catalog,previewRoster,emptyDeckBook(),make(['ssr46','frost-guard','ice-bead']))).book
  const weak=[{id:'ssr46',stars:1}] as const
  const loaded=normalizeDeckBook(catalog,b)
  expect(loaded.decks[0].cards).toEqual(b.decks[0].cards)
  expect(deckProblem(catalog,weak,loaded.decks[0].cards)).toBe('Карта не открыта')
  expect(writeDeck(catalog,weak,loaded,{...loaded.decks[0],cards:[...loaded.decks[0].cards,'frost-guard']}).ok).toBe(false)
  const fixed=ok(writeDeck(catalog,weak,loaded,removeDeckCard(loaded.decks[0],'frost-guard'))).book
  expect(deckProblem(catalog,weak,fixed.decks[0].cards)).toBeNull()
 })
 it('caps named decks, deletes voluntarily, keeps never-reused IDs',()=>{
  let book=emptyDeckBook()
  for(let i=0;i<bookLimit;i++)book=ok(writeDeck(catalog,previewRoster,book,freshDraft(book))).book
  expect(writeDeck(catalog,previewRoster,book,freshDraft(book)).ok).toBe(false)
  expect(deleteDeck(book,999)).toBe(book)
  const smaller=deleteDeck(book,1)
  expect(book.decks.length).toBe(bookLimit)
  const next=ok(writeDeck(catalog,previewRoster,smaller,freshDraft(smaller)))
  expect(next.id).toBe(bookLimit+1)
  expect(next.book.decks.some(d=>d.id===1)).toBe(false)
 })
 it('normalizes malformed JSON-like records without replacing invalid deck cards',()=>{
  const base=ok(writeDeck(catalog,previewRoster,emptyDeckBook(),make())).book
  expect(normalizeDeckBook(catalog,base)).toEqual(base)
  expect(normalizeDeckBook(catalog,null)).toEqual(emptyDeckBook())
  expect(normalizeDeckBook(catalog,{...base,version:9})).toEqual(emptyDeckBook())
  const d=base.decks[0],broken={...base,decks:[d,{...d,id:5,cards:['bogus']},{...d,id:6,cards:['ice-bead','ice-bead','ice-bead']},d,null]}
  expect(normalizeDeckBook(catalog,broken).decks).toEqual([d])
  expect(normalizeDeckBook(catalog,{...base,nextId:1}).nextId).toBe(2)
 })
 it('statistics count duplicates, all card types and a 7+ bucket correctly',()=>{
  const s=deckStats(catalog,['ssr46','ice-bead','ice-bead','coral-blade','frost-fox','snare-thread','ssr44'])
  expect(s.total).toBe(7);expect(s.legendary).toBe(2)
  expect(s.types).toEqual({unit:3,spell:2,weapon:1,secret:1})
  expect(s.buckets).toEqual([0,2,3,0,0,0,1,1])
  expect(s.average).toBe(21/7);expect(s.unique).toBe(false)
 })
})
describe('Custom decks and persistence',()=>{
 it('starts actual training and campaign with only the selected cards and leaves enemy script order intact',()=>{
  const d={cards:[...names,'life-seed','fire-spark'],seed:123}
  const train=training(previewRoster,undefined,undefined,'ambush',false,d)
  const story=campaignBattle(previewRoster,'novice',emptyCampaign(),undefined,undefined,false,d)
  expect(playerCards(train).sort()).toEqual([...d.cards].sort())
  expect(playerCards(story).sort()).toEqual([...d.cards].sort())
  expect(enemyCards(train)).toEqual(enemyCards(training(previewRoster,undefined,undefined,'ambush')))
  expect(enemyCards(story)).toEqual(enemyCards(campaignBattle(previewRoster,'novice',emptyCampaign())))
  expect(train).toEqual(training(previewRoster,undefined,undefined,'ambush',false,d))
  expect(playerCards(train)).not.toEqual(playerCards(training(previewRoster,undefined,undefined,'ambush',false,{...d,seed:456})))
  expect(train.sides[0].uniqueDeck).toBe(true)
  d.cards.push('cultist');expect(playerCards(train)).not.toContain('cultist')
 })
 it('validates ownership at start and never lets custom decks bypass a locked stage',()=>{
  const bad={cards:['frost-lord'],seed:1}
  expect(()=>training(previewRoster,undefined,undefined,'acolytes',false,bad)).toThrow('Карта не открыта')
  expect(()=>campaignBattle(previewRoster,'novice',emptyCampaign(),undefined,undefined,false,bad)).toThrow('Карта не открыта')
  expect(()=>campaignBattle(previewRoster,'archon',emptyCampaign(),undefined,undefined,false,{cards:names,seed:1})).toThrow('Stage locked')
 })
 it('preserves the legacy shuffle option and deterministic custom shuffle',()=>{
  const decks=[names,['cultist','cultist-guard','cultist','cultist-guard','cultist']] as const
  const a=startBattle(catalog,decks,{shuffle:true,seed:31})
  const b=startBattle(catalog,decks,{shuffle:[true,true],seed:31})
  expect(a).toEqual(b)
  expect(startBattle(catalog,decks,{shuffle:[false,false],seed:31})).toEqual(startBattle(catalog,decks,{seed:31}))
 })
 it('keeps demo and real books separate, rejects stale revisions, supports storage unavailable',()=>{
  const map=new Map<string,string>(),store={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)}}
  const demo=deckKey(true),game=deckKey(false),first=ok(writeDeck(catalog,previewRoster,emptyDeckBook(),make())).book
  expect(demo).not.toBe(game);expect(persistDecks(store,demo,first,0)).toBe('saved')
  expect(loadDecks(store,demo)).toEqual(first);expect(loadDecks(store,game)).toEqual(emptyDeckBook())
  const later=ok(writeDeck(catalog,previewRoster,first,make(['ssr46']))).book
  expect(persistDecks(store,demo,later,0)).toBe('conflict')
  expect(loadDecks(store,demo)).toEqual(first)
  expect(persistDecks(store,demo,later,1)).toBe('saved')
  expect(loadDecks(store,demo)).toEqual(later)
  expect(persistDecks({getItem:()=>null,setItem:()=>{throw Error('quota')}},game,first,0)).toBe('unavailable')
 })
})
