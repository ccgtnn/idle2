// Offline-only instrumentation. Tentative dispatches never count as actual events.
import type {Battle, BattleStep, CardId, Side} from '../../src/modules/cards/model'
type Seen={id:CardId;copied:boolean}
type Counts={seen:number;eligible:number;played:number;copiedPlayed:number;held:number;reveal:number;mana:number;immediate:number}
export type CardObservation=Counts&{id:CardId}
export type GameObservation={deck:string;stage:string;seed:number;policy:string;winner:Battle['winner'];turn:number;health:number;cards:CardObservation[]}
const empty=():Counts=>({seen:0,eligible:0,played:0,copiedPlayed:0,held:0,reveal:0,mana:0,immediate:0})
export class CardTrace{
 private instances=new Map<number,Seen>()
 private eligible=new Set<number>()
 private played=new Set<number>()
 private counts=new Map<CardId,Counts>()
 private row(id:CardId){let r=this.counts.get(id);if(!r){r=empty();this.counts.set(id,r)}return r}
 constructor(private side:Side=0){}
 observe(b:Battle){
  for(const h of b.sides[this.side].hand)if(!this.instances.has(h.uid)){
   this.instances.set(h.uid,{id:h.card,copied:!!h.copied})
   if(!h.copied)this.row(h.card).seen++
  }
 }
 offer(uid:number){
  const h=this.instances.get(uid)
  if(h&&!h.copied&&!this.eligible.has(uid)){this.eligible.add(uid);this.row(h.id).eligible++}
 }
 accept(step:BattleStep,immediate=0,mana=0){
  const a=step.command
  if(a.kind==='play'&&a.side===this.side&&!this.played.has(a.hand)){
   const h=this.instances.get(a.hand)
   if(h){
    this.played.add(a.hand);const r=this.row(h.id)
    if(h.copied)r.copiedPlayed++
    else {this.offer(a.hand);r.played++;r.immediate+=immediate;r.mana+=mana}
   }
  }
  for(const e of step.after.events)if(e.side===this.side&&e.type==='secretReveal'&&e.card)this.row(e.card).reveal++
  this.observe(step.after)
 }
 finish(b:Battle):CardObservation[]{
  const held=new Map<CardId,number>()
  for(const h of b.sides[this.side].hand)if(!h.copied)held.set(h.card,(held.get(h.card)??0)+1)
  return [...this.counts].map(([id,r])=>({id,...r,held:held.get(id)??0})).sort((a,b)=>a.id.localeCompare(b.id))
 }
}
export function summarize(games:readonly GameObservation[],decks:Readonly<Record<string,readonly CardId[]>>,ids:readonly CardId[]){
 const result=new Map(ids.map(id=>[id,{id,deckGames:0,seenGames:0,eligibleGames:0,playedGames:0,seenWins:0,playedWins:0,notPlayedWins:0,...empty()}]))
 for(const g of games){
  const rows=new Map(g.cards.map(r=>[r.id,r]))
  for(const id of new Set(decks[g.deck])){
   const r=result.get(id);if(!r)continue
   r.deckGames++;const c=rows.get(id);if(!c)continue
   for(const k of Object.keys(empty()) as (keyof Counts)[])r[k]+=c[k]
   if(c.seen){r.seenGames++;if(g.winner===0)r.seenWins++}
   if(c.eligible)r.eligibleGames++
   if(c.played){r.playedGames++;if(g.winner===0)r.playedWins++}
   else if(c.seen&&g.winner===0)r.notPlayedWins++
  }
 }
 return [...result.values()]
}

// Observational pair screen, local to a fixed deck. Require both cards to have
// appeared; do not mistake a generated copy or a card left in the deck for play.
export function summarizePairs(games:readonly GameObservation[],decks:Readonly<Record<string,readonly CardId[]>>){
 const rows=new Map<string,{deck:string;a:CardId;b:CardId;bothSeen:number;bothPlayed:number;bothPlayedWins:number;otherWins:number}>()
 for(const g of games){
  const members=new Set(decks[g.deck])
  const seen=g.cards.filter(r=>r.seen>0&&members.has(r.id)).sort((a,b)=>a.id.localeCompare(b.id))
  for(let i=0;i<seen.length;i++)for(let j=i+1;j<seen.length;j++){
   const a=seen[i],b=seen[j],key=JSON.stringify([g.deck,a.id,b.id])
   let r=rows.get(key)
   if(!r){r={deck:g.deck,a:a.id,b:b.id,bothSeen:0,bothPlayed:0,bothPlayedWins:0,otherWins:0};rows.set(key,r)}
   r.bothSeen++
   if(a.played&&b.played){r.bothPlayed++;if(g.winner===0)r.bothPlayedWins++}
   else if(g.winner===0)r.otherWins++
  }
 }
 return [...rows.values()].sort((a,b)=>a.deck.localeCompare(b.deck)||a.a.localeCompare(b.a)||a.b.localeCompare(b.b))
}
