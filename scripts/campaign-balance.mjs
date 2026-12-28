// Run with node scripts/campaign-balance.mjs [sample size] [coast|mountains] [bridge|cables]. Synthetic profiles only.
import {createServer} from 'vite'
const count=Number(process.argv[2]??100)
if(!Number.isSafeInteger(count)||count<1)throw Error('Specify a positive sample size')
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const load=path=>server.ssrLoadModule('/src/'+path+'.ts')
  const {arrange,teamOf}=await load('apps/game/expedition/formation')
  const {challenge,prize}=await load('apps/game/expedition/river')
  const {chapterSize,chapterOf,firstActEnd,lastCampaignStage}=await load('apps/progress/campaign')
  const {claimStarter}=await load('apps/progress/starter')
  const {recruit}=await load('apps/progress/recruit')
  const {train,plan}=await load('apps/progress/training')
  const {credit}=await load('modules/inventory/wallet')
  const {simulate}=await load('modules/battle/index')
  const {quote}=await load('modules/economy/earned')

  const [destination,assault='bridge']=process.argv.slice(3)
  if((destination&&!['coast','mountains'].includes(destination))||!['bridge','cables'].includes(assault))
    throw Error('Choose coast or mountains, then bridge or cables')
  const end=destination?lastCampaignStage:firstActEnd
  // Same first twenty pulls, fixed roster, auto ultimates. Bank later tickets.
  function run(seed,profile){
    const s={wallet:{}}
    claimStarter(s,0)
    for(let i=0;i<2;i++)recruit(s,'normal',10,0,seed)
    const rates={seed:(seed^12345)>>>0,reps:{},carry:{}}
    const book=s.party.book,slots=arrange(book)
    const ids=slots.filter(Boolean)
    for(const id of ids)train(s,id,1,0,'max')
    let firstBlock=end
    for(let n=1;n<=end;n++){
      const chapter=chapterOf(n)
      if(profile && (n-1)%chapterSize===0){
        const events=profile===1?['sleep','task','task','task']:
          ['sleep','excellent','task','task','task','strength','pushups']
        for(let day=0;day<7;day++)for(const kind of events){
          const grant=quote(rates,{kind,from:0,units:kind==='pushups'?25:1},chapter)
          s.wallet=credit(s.wallet,grant.amounts)
        }
      }
      // Spend only on a fighter we can improve. Try to keep their levels even.
      for(;;){
        const id=[...ids].sort((a,b)=>book[a].level-book[b].level).find(id=>{
          const step=plan(id,book[id],chapter)
          return step && Object.entries(step.cost).every(([item,q])=>(s.wallet[item]??0)>=q)
        })
        if(!id)break
        train(s,id,chapter,0)
      }
      // If auto-formation loses, try one pair swap. Restore the original lineup at the next stage.
      const wins=team=>simulate(challenge(n,team,false,[],{destination,assault})).winner==='A'
      const team=teamOf(book,slots)
      if(!wins(team)){
        firstBlock=Math.min(firstBlock,n-1)
        let passed=false
        for(let a=0;a<4 && !passed;a++)for(let b=a+1;b<5;b++){
          const copy=team.slice()
          copy[a]=team[b]
          copy[b]=team[a]
          if(wins(copy)){passed=true;break}
        }
        if(!passed)return {cleared:n-1,firstBlock}
      }
      s.wallet=credit(s.wallet,prize(n))
    }
    return {cleared:end,firstBlock}
  }
  for(const profile of [0,1,2]){
    const stops={}
    let first=0,both=0,autoFirst=0,autoBoth=0
    for(let i=1;i<=count;i++){
      const {cleared,firstBlock}=run(Math.imul(i,0x9e3779b1)>>>0,profile)
      if(firstBlock>=chapterSize)autoFirst++
      if(firstBlock===end)autoBoth++
      if(cleared>=chapterSize)first++
      if(cleared===end)both++
      else stops[cleared+1]=(stops[cleared+1]??0)+1
    }
    console.log({profile,count,autoFirst,autoBoth,first,both,stops})
  }
}finally{await server.close()}
