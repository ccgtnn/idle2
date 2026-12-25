import {catalog,offers,requiresMagic,type Perk,type Ranks} from './perks'
import {roll,stat,talent,type Build} from './tree'
export type Luck={seed:number,round:number,hero:string,perks:Ranks,build?:Build,rerolled?:boolean,remainingCards?:string[]}
const draw=(s:Luck,k:number,p:number)=>roll(s.seed,s.round,Number(!!s.rerolled),k,p)
export const rerollable=(s:Luck)=>!s.rerolled&&!s.remainingCards&&draw(s,40,stat(s.build,'reroll'))
export const extraPick=(s:Luck)=>!s.remainingCards&&(talent(s.build,5)||draw(s,41,stat(s.build,'choice')))
export const enhanced=(s:Luck)=>draw(s,42,stat(s.build,'upgrade'))
export function deal(s:Luck,round:number):Perk[]{
 if(s.remainingCards)return catalog.filter(p=>s.remainingCards!.includes(p.id))
 const seed=(s.seed^Math.imul(round+1,2654435761)^(s.rerolled?0xa2052d:0))>>>0
 const cards=offers(s.perks,seed,round,s.hero==='solo')
 if(!s.build)return cards
 const available=()=>catalog.filter(p=>p.from<=round&&(s.hero!=='solo'||!requiresMagic(p.id))&&(s.perks[p.id]??0)<3&&!cards.includes(p))
 for(const [i,tier] of (['rare','legend'] as const).entries()){
  if(!draw(s,43+i,stat(s.build,tier)))continue
  const pool=available().filter(p=>p.rarity===tier),j=cards.findIndex(c=>!c.rarity)
  if(pool.length&&j>=0)cards[j]=pool[seed%pool.length]
 }
 const pool=available()
 if(pool.length&&draw(s,45,stat(s.build,'four')))cards.push(pool[seed%pool.length])
 return cards
}
