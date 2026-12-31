import {writeFileSync,readFileSync} from 'node:fs'
import {campaignStages,campaignBattle,catalog,dispatch,previewRoster,archetypes,fillDeck,trainingDeck,availableCards,validateDeck,type HeroStars,type CampaignProgress} from '../../src/modules/cards/index'
import {playBattle,type Policy} from './policy'
import {summarize,type GameObservation} from './metrics'
const args=process.argv.slice(2),output=args[0]??'/tmp/cards-study.json'
const flag=(k:string)=>args.includes(k)?args[args.indexOf(k)+1]:undefined
const seedSet=flag('--seeds')?.split(',').map(Number)??[11,46,106,211,337,503]
const only=flag('--decks')?.split(',')
const roster:HeroStars[]=previewRoster.map(h=>({...h,stars:Math.max(h.stars,...Object.values(catalog).filter(c=>c.hero===h.id).map(c=>c.unlockAt??0))}))
const collect=availableCards(catalog,roster),ids=collect.map(c=>c.id)
const lower=roster.filter(h=>!archetypes.some(a=>a.heroes.some(id=>id===h.id)))
const themes=[...archetypes.map(a=>({id:a.id,name:a.name,heroes:[...a.heroes],singleton:a.id==='singleton',early:false})),...Array.from({length:Math.ceil(lower.length/5)},(_,i)=>({id:'early-'+(i+1),name:'Ранний набор '+(i+1),heroes:lower.slice(i*5,i*5+5).map(h=>h.id),singleton:false,early:true}))]
const decks:Record<string,string[]>=flag('--manifest')?JSON.parse(readFileSync(flag('--manifest')!,'utf8')):Object.fromEntries(themes.map(t=>{
 const allowed=t.early?lower:roster
 const cards=collect.filter(c=>t.heroes.some(h=>c.hero===h)).map(c=>c.id)
 return [t.id,fillDeck(catalog,allowed,{name:t.name,cards,singleton:t.singleton},trainingDeck(allowed,t.heroes[0],t.singleton,true)).cards]
}))
for(const [id,deck] of Object.entries(decks)){const e=validateDeck(catalog,roster,deck);if(e||deck.length!==30)throw Error(id+': '+(e??deck.length))}
if(!only&&ids.some(id=>!Object.values(decks).some(d=>d.includes(id))))throw Error('Coverage incomplete')
if(flag('--save-manifest'))writeFileSync(flag('--save-manifest')!,JSON.stringify(decks,null,2))
const games:GameObservation[]=[]
const stages=flag('--stages')?.split(',')
for(const [deck,cardIds] of Object.entries(decks)){
 if(only&&!only.includes(deck))continue
 const from=games.length
 for(const [i,s] of campaignStages.entries()){
  if(stages&&!stages.includes(s.id))continue
  const progress:CampaignProgress={version:1,cleared:campaignStages.slice(0,i).map(s=>s.id)}
  for(const [j,seed] of seedSet.entries()){
   const policy:Policy=j%2===0?'pressure':'control'
   const b=campaignBattle(roster,s.id,progress,undefined,false,false,{cards:cardIds,seed},true)
   const opening=dispatch(catalog,b,{kind:'mulligan',side:0,uids:b.sides[0].hand.filter(h=>catalog[h.card].mana>=4).map(h=>h.uid)})
   if(!opening.ok)throw Error(opening.reason)
   const result=playBattle(catalog,opening.state,policy)
   games.push({deck,stage:s.id,seed,policy,winner:result.battle.winner,turn:result.battle.turn,health:result.battle.sides[0].health,cards:result.cards})
  }
 }
 const rows=games.slice(from)
 console.log(deck,rows.filter(g=>g.winner===0).length+'/'+rows.length)
}
writeFileSync(output,JSON.stringify({seeds:seedSet,decks,catalog:Object.fromEntries(collect.map(c=>[c.id,{name:c.name,type:c.type,rarity:c.rarity,mana:c.mana,hero:c.hero}])),games,summary:summarize(games,decks,ids)}))
