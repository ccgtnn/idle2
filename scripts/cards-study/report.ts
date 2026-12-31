// Compare two matched, frozen studies. Run via cards:study -- --report.
import {readFileSync,writeFileSync} from 'node:fs'
import {summarize,summarizePairs,type GameObservation} from './metrics'
type Snapshot={name:string;type:string;rarity:string;mana:number;hero:string}
type Study={seeds:number[];decks:Record<string,string[]>;catalog:Record<string,Snapshot>;games:GameObservation[];summary:ReturnType<typeof summarize>}
const [,,flag,prefix,...paths]=process.argv
if(flag!=='--report'||!prefix||paths.length!==4)throw Error('Expected --report <output-prefix> <before> <after> <hold-before> <hold-after>')
const studies:Study[]=paths.map(p=>JSON.parse(readFileSync(p,'utf8')))
const [before,after,holdBefore,holdAfter]=studies
const keys=(s:Study)=>s.games.map(g=>JSON.stringify([g.deck,g.stage,g.seed,g.policy])).sort()
for(const s of studies){
 if(!s.catalog)throw Error('Missing catalog snapshot')
 if(JSON.stringify(s.decks)!==JSON.stringify(before.decks))throw Error('Different deck manifests')
}
for(const [a,b] of [[before,after],[holdBefore,holdAfter]])if(JSON.stringify(keys(a))!==JSON.stringify(keys(b)))throw Error('Different matched trials')
const combined=(a:Study,b:Study)=>[...a.games,...b.games]
const ids=before.summary.map(r=>r.id)
const both=[combined(before,holdBefore),combined(after,holdAfter)]
const totals=both.map(g=>summarize(g,before.decks,ids))
const byCard=studies.map(s=>new Map(s.summary.map(r=>[r.id,r])))
const fields=['seen','eligible','played','held','copiedPlayed','reveal','seenGames','seenWins','playedGames','playedWins','notPlayedWins','mana','immediate'] as const
const ratio=(a:number,b:number)=>b?+(a/b).toFixed(4):''
const csv=(rows:unknown[][])=>rows.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n'
writeFileSync(prefix+'.csv','\ufeff'+csv([
 ['id','name','type','rarity','mana_before','mana_after',...['before','after','hold_before','hold_after'].flatMap(s=>[...fields.map(k=>s+'_'+k),s+'_play_per_eligible',s+'_win_if_played',s+'_win_if_seen_not_played',s+'_mean_immediate'])],
 ...ids.map(id=>{const c=after.catalog[id];return [id,c.name,c.type,c.rarity,before.catalog[id].mana,c.mana,...byCard.flatMap(m=>{const r=m.get(id)!;return [...fields.map(k=>r[k]),ratio(r.played,r.eligible),ratio(r.playedWins,r.playedGames),ratio(r.notPlayedWins,r.seenGames-r.playedGames),ratio(r.immediate,r.played)]})]})
]))
const pairs=both.map(g=>summarizePairs(g,before.decks))
const allPairs=pairs.map(p=>new Map(p.map(r=>[JSON.stringify([r.deck,r.a,r.b]),r])))
const candidates=[...new Set(allPairs.flatMap(m=>[...m.keys()]))].flatMap(k=>{
 const match=allPairs.map(m=>m.get(k))
 if(!match.some(r=>r&&r.bothSeen>=12&&r.bothPlayed>=5&&r.bothSeen-r.bothPlayed>=5))return []
 const [deck,a,b]=JSON.parse(k) as string[]
 return [{deck,a,b,match}]
})
writeFileSync(prefix+'-pairs.csv','\ufeff'+csv([
 ['deck','id_a','name_a','id_b','name_b',...['before','after'].flatMap(p=>['both_seen','both_played','both_wins','other_wins','win_if_both_played','win_if_not_both_played'].map(k=>p+'_'+k))],
 ...candidates.map(({deck,a,b,match})=>[deck,a,after.catalog[a]?.name,b,after.catalog[b]?.name,...match.flatMap(r=>r?[r.bothSeen,r.bothPlayed,r.bothPlayedWins,r.otherWins,ratio(r.bothPlayedWins,r.bothPlayed),ratio(r.otherWins,r.bothSeen-r.bothPlayed)]:Array(6).fill(''))])
]))
console.log('Cards',ids.length,'pair candidates',candidates.length,'wins',both.map(g=>g.filter(r=>r.winner===0).length),'played coverage',totals.map(t=>t.filter(r=>r.played).length))
