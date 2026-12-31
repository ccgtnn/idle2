import {expect,it} from 'vitest'
import {campaignStages,campaignBattle,catalog,dispatch,trainingOpponentSteps,previewRoster,aims,vacant,attackTargets,heroAttackTargets,heroPowerTargets,emptyCampaign,recordVictory,slots,archetypes,fillDeck,trainingDeck,type Battle,type Command,type Target,type HeroStars,type CampaignProgress} from '../src/modules/cards/index'
// A minimal reproducible playtest, not the runtime opponent or a balance guarantee.
function playthrough(i:number,progress:CampaignProgress,focus?:HeroStars['id']){
 return playBattle(campaignBattle(previewRoster,campaignStages[i].id,progress,focus,undefined,!!focus))
}
function playBattle(initial:Battle){
 let b=initial
 const run=(a:Command)=>{const r=dispatch(catalog,b,a);if(!r.ok)return false;b=r.state;return true}
 const target=(ts:Target[],face=true)=>ts.find(t=>t.kind==='hero'&&(face?t.side===1:t.side===0))??ts[0]
 for(let round=0;round<40&&b.winner===null;round++){
  for(let k=0;k<30&&b.winner===null;k++){
   const f=b.sides[0]
   let changed=false
   for(const h of [...f.hand].sort((x,y)=>catalog[y.card].mana-catalog[x.card].mana)){
    const c=catalog[h.card];if(c.mana>f.mana)continue
    const slot=c.type==='unit'?vacant(b,0):undefined
    if(c.type==='unit'&&slot===undefined||c.type==='weapon'&&f.weapon)continue
    const ts=c.aim?aims(b,0,c.aim):[]
    let t=target(ts,c.aim!=='allyCharacter')
    if(c.aim==='allyUnit')t=ts.filter(t=>t.kind==='unit').sort((x,y)=>{
     const attack=(t:Target)=>t.kind==='unit'?f.board[t.slot]?.attack??0:0
     return attack(y)-attack(x)
    })[0]
    if(c.aim==='enemyRow')t=ts.sort((x,y)=>{
     const n=(t:Target)=>t.kind==='row'?b.sides[1].board.slice(t.row*4,t.row*4+4).filter(Boolean).length:0
     return n(y)-n(x)
    })[0]
    if(run({kind:'play',side:0,hand:h.uid,slot,target:t})){changed=true;break}
   }
   if(changed)continue
   for(const slot of slots){const t=target(attackTargets(catalog,b,0,slot));if(t&&run({kind:'attack',side:0,slot,target:t})){changed=true;break}}
   if(changed)continue
   const ht=target(heroAttackTargets(catalog,b,0));if(ht&&run({kind:'heroAttack',side:0,target:ht}))continue
   const pt=target(heroPowerTargets(b,0));if(pt&&run({kind:'heroPower',side:0,target:pt}))continue
   break
  }
  if(b.winner!==null)break
  run({kind:'end',side:0});b=trainingOpponentSteps(b,true).at(-1)?.after??b
 }
 return b
}
it('all six battles are actually winnable with a developed nature and a developed tempo set',()=>{
 for(const focus of ['ssr23','tiger'] as const){
  let progress=emptyCampaign()
  for(const [i,s] of campaignStages.slice(0,6).entries()){
   const result=playthrough(i,progress,focus)
   expect(result.winner,s.id+' / '+focus).toBe(0)
   progress=recordVictory(progress,s.id,result)
  }
  expect(progress.cleared).toEqual(campaignStages.slice(0,6).map(s=>s.id))
 }
})
it('the simple mixed deck wins the opening and does not automatically defeat the final boss',()=>{
 expect(playthrough(0,emptyCampaign()).winner).toBe(0)
 const progress:CampaignProgress={version:1,cleared:campaignStages.slice(0,5).map(s=>s.id)}
 const last=playthrough(5,progress)
 expect(last.winner).toBe(1);expect(recordVictory(progress,'archon',last)).toEqual(progress)
})

it('all paired archetypes have a viable opening against the first boss with a shuffled custom deck',()=>{
 for(const a of archetypes){
  const draft=fillDeck(catalog,previewRoster,{name:a.name,cards:[...a.heroes],singleton:a.id==='singleton'},trainingDeck(previewRoster,a.heroes[0],a.id==='singleton',true))
  let victories=0
  for(const seed of [11,46,106]){
   const b=campaignBattle(previewRoster,'novice',emptyCampaign(),undefined,false,false,{cards:draft.cards,seed},true)
   const uids=b.sides[0].hand.filter(h=>catalog[h.card].mana>=4).map(h=>h.uid)
   const opening=dispatch(catalog,b,{kind:'mulligan',side:0,uids})
   expect(opening.ok).toBe(true)
   if(!opening.ok)throw Error(opening.reason)
   if(playBattle(opening.state).winner===0)victories++
  }
  expect(victories,a.name+' / 3 seeds').toBeGreaterThanOrEqual(2)
 }
})

it('chapter II admits multiple developed archetypes, not a single required heroine',()=>{
 const table:Record<string,string[]>={}
 for(const a of archetypes){
  table[a.name]=[]
  for(const [i,s] of campaignStages.entries()){
   if(s.chapter!=='rift')continue
   const progress:CampaignProgress={version:1,cleared:campaignStages.slice(0,i).map(x=>x.id)}
   const result=playthrough(i,progress,a.heroes[0])
   if(result.winner===0)table[a.name].push(s.id)
  }
 }
 for(const s of campaignStages.filter(s=>s.chapter==='rift'))expect(Object.values(table).filter(ids=>ids.includes(s.id)).length,s.id).toBeGreaterThanOrEqual(2)
 expect(Object.values(table).filter(ids=>ids.length===4).length).toBeGreaterThanOrEqual(1)
})

it('five first-star heroines are sufficient to challenge the opening boss without SSR',()=>{
 const starters=[['cat','r02','r03','r04','r07'],['wolf','sr02','sr03','sr04','sr06'],['cat','r02','sr03','sr06','fox']] as const
 for(const ids of starters){
  const roster=ids.map(id=>({id,stars:1}))
  const result=playBattle(campaignBattle(roster,'novice',emptyCampaign()))
  expect(result.winner,ids.join(',')).toBe(0)
 }
})
