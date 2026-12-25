import {expect,it} from 'vitest'
import {begin,cast,explore,advance,resolveWave} from '../src/modules/dungeon/battle'
import {board,hint,play,playable} from '../src/modules/dungeon'
import {depths,fieldWave,settleDiamonds} from '../src/modules/dungeon/depths'
import {turn} from '../src/modules/dungeon/turn'
import {initial,enter,checkpoint,decode,encode} from '../src/modules/dungeon/progress'
import {dungeonOperation,projection} from '../src/apps/game/dungeon'
import {initialGame} from '../src/apps/progress/settle'
const at=1797997320000
const cells=board(5,43).cells
const wave=(removed:number[])=>({before:cells,after:cells,removed,origins:cells.map((_,i)=>i),fired:[],rocks:[]})
it('passes the rim on a match, follows falling gems and pays only once per floor',()=>{
 const d={...depths(0,43,5,'solo'),rim:2}
 const w=wave([2])
 w.origins[2]=-3
 expect(fieldWave(d,w,'solo',0).depths.rim).toBe(2)
 w.origins[22]=2
 const landed=fieldWave(d,w,'solo',0).depths
 expect(landed).toMatchObject({rim:-1,bonus:[0]})
 expect(fieldWave(landed,w,'solo',0).depths.bonus).toEqual([0])
 expect(fieldWave(d,{...wave([2]),blasts:[2]},'solo',0).depths.bonus).toEqual([0])
})
it('collects the diamond on a real explosion and never changes the original board',()=>{
 const b=board(7,11,true),s=explore(begin(6,'tiger'))
 const hit=play(b,24,25)!.waves[0].blasts!.find(i=>i!==24&&i!==25)!
 s.depths!.rim=hit
 const a=turn(b,24,25,s)
 expect(a.outcomes.at(-1)?.depths?.bonus).toEqual([6])
 expect(turn(b,24,25,s)).toEqual(a)
 expect(s.depths?.rim).toBe(hit)
})
it('tracks a moving rim across a swap and saves it with the actual resolved board',()=>{
 const p=enter(initial(at),at,'solo',1,0),{fight,board:b}=p.run!
 const [a,c]=hint(b)!
 fight.depths!.rim=a
 const {result,outcomes}=turn(b,a,c,fight)
 const next=checkpoint(p,{fight:outcomes.at(-1)!,board:result!.state},at)
 if(next.run)expect(decode(encode(next)).run).toEqual(next.run)
 expect(turn(b,a,a,fight).result).toBeUndefined()
})
it('pays only cleared floors since portal entry and resets by settlement day',()=>{
 const d={...depths(12,42,7,'cel'),from:10,bonus:[11,12]}
 const a=settleDiamonds(d,11,'2026-12-25')
 expect(a).toEqual({earned:3,daily:{date:'2026-12-25',paid:[10,11]}})
 expect(settleDiamonds(d,12,'2026-12-25',a.daily).earned).toBe(2)
 expect(settleDiamonds(d,11,'2026-12-24',a.daily).earned).toBe(0)
 expect(settleDiamonds(d,11,'2026-12-26',a.daily).earned).toBe(3)
})
it('uses the same wallet across runs, protects cleared floors and rejects duplicate payouts',()=>{
 const game=initialGame([],1)
 game.wallet={crystals:100}
 for(const [key,fee] of [['one',0],['two',100]] as const){
  dungeonOperation(game,{kind:'start',modern:true,hero:'solo',floor:1,fee},at+(fee?360000:0),key)
  const p=projection(game,at),fight=p.run!.fight
  const winner={...fight,enemy:0,depths:{...fight.depths!,bonus:[0],rim:-1}}
  const next=advance(winner)
  const run={fight:{...next,hp:0},board:board(5,44,false,[0,1,2,3])}
  const req={kind:'end',snapshot:encode({...p,run,hp:0,best:2}),key,abandon:false} as const
  expect(dungeonOperation(game,req,at+(fee?360000:0),key+'end').amounts.crystals).toBe(fee?undefined:2)
  expect(()=>dungeonOperation(game,req,at,'repeat')).toThrow()
 }
 expect(game.wallet.crystals).toBe(2)
})
it('requires the active track in order, but accepts a constellation in any order',()=>{
 const tiger=depths(0,43,5,'tiger'),[a,b,c]=tiger.marks
 expect(fieldWave(tiger,wave([c]),'tiger',0).depths.marks).toHaveLength(3)
 expect(fieldWave(tiger,wave([c]),'tiger',0).shield).toBe(0)
 expect(fieldWave(tiger,wave([a]),'tiger',0).shield).toBe(6)
 const second=fieldWave(tiger,wave([a]),'tiger',0).depths
 const third=fieldWave(second,wave([b]),'tiger',0).depths
 expect(fieldWave(third,wave([c]),'tiger',0).attack).toBe(12)
 const cel=depths(0,43,5,'cel')
 expect(fieldWave(cel,wave([...cel.marks].reverse()),'cel',0).shield).toBe(6)
})
it('grows a flower in two waves, cures poison and renews the garden',()=>{
 let f={...explore(begin(21,'flora')),hp:30,venom:true,charge:9}
 const w=wave([f.depths!.marks[0]])
 const first=resolveWave(f,w)
 const healed=resolveWave(first,w)
 expect(healed.hp).toBe(first.hp+2)
 expect(healed.venom).toBe(false)
 expect(cast(healed).hp).toBe(healed.hp+4)
 expect(cast(healed).depths?.marks).toHaveLength(3)
})
it('detonates all barrels on the first valid swap and reverses gravity for two moves',()=>{
 for(const id of ['iskra','astra'] as const){
  const s=cast({...explore(begin(6,id)),charge:9})
  const b=board(7,49),[a,c]=hint(b)!
  const t=turn(b,a,c,s)
  expect(playable(t.result!.state)).toBe(true)
  if(id==='iskra')expect(t.result!.waves[0].barrels).toHaveLength(3)
  else{
   expect(t.result!.waves[0].origins.some(i=>i>=49)).toBe(true)
   expect(t.outcomes.at(-1)!.depths!.reverse).toBe(1)
  }
  expect(enter(initial(at),at,id,1,0).run).toBeNull()
 }
})
it('keeps the new rewards out of historical replays and guest trials out of the wallet',()=>{
 const game=initialGame([],2)
 expect(()=>dungeonOperation(game,{kind:'start',hero:'flora',floor:1,fee:0,modern:true},at,'guest')).toThrow()
 dungeonOperation(game,{kind:'start',hero:'solo',floor:1,fee:0},at,'old')
 const p=projection(game,at)
 expect(p.run!.fight.depths).toBeUndefined()
 const snapshot=encode({...p,run:{...p.run!,fight:{...p.run!.fight,enemy:0}}})
 const receipt=dungeonOperation(game,{kind:'end',key:'old',snapshot,abandon:true},at,'end')
 expect(receipt.amounts.crystals).toBeUndefined()
 expect(projection(game,at).daily).toBeUndefined()
})
it('limits barrel splash to the cross while normal blast powers keep their diagonals',()=>{
 const b=board(7,43)
 const [a,c]=hint(b)!
 const plain=play(b,a,c)!.waves[0]
 const barrel=24
 const fired=play(b,a,c,{barrels:[barrel],primed:true})!.waves[0]
 expect(fired.barrels).toEqual([24])
 expect(new Set(fired.blasts)).toEqual(new Set([...plain.blasts!,17,23,24,25,31]))
})
it('gives Astra armor per cascade wave only, respecting the cap and preserving her sword bonus',()=>{
 const f=explore(begin(6,'astra'))
 const swords={before:[1,2,3].map(id=>({kind:0,id})),removed:[0,1,2]}
 const first=resolveWave(f,swords)
 expect(first).toMatchObject({armor:0,enemy:84})
 const next=resolveWave(first,swords,2)
 expect(next).toMatchObject({armor:2,enemy:66})
 expect(resolveWave({...next,armor:29},swords,3).armor).toBe(30)
 expect(cast({...f,charge:9})).toMatchObject({enemy:66,depths:{reverse:2}})
})
