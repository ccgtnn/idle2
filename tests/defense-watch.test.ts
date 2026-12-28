import {it,expect} from 'vitest'
import {Watch,defenders,readMastery,spare,record,learn,watchWaves,passive,pads,onRoad,end} from '../src/modules/defense'
import {collection} from '../src/apps/game/defense/collection'
import {rosterMotion,rosterSheet} from '../src/apps/game/defense/watch-sprites'
const full=collection([],true)
it('binds all portraits, caps copies and never grants album entries in game',()=>{
 expect(full).toHaveLength(70)
 expect(full.filter(h=>!!h.image)).toHaveLength(70)
 expect(full.filter(h=>h.skill>=0).map(h=>h.skill).sort()).toEqual([0,1,2,3,4,5])
 expect(full.filter(h=>passive(h.i))).toHaveLength(21)
 expect(collection([])).toEqual([])
 const owned=collection([{id:'cat',name:'Мира',copies:1,stars:1,skill:0}])
 expect(owned.map(h=>h.name)).toEqual(['Мира'])
 const w=new Watch(owned,readMastery())
 expect(w.place(0,1)).toBe(false)
 expect(w.place(0,0)).toBe(true)
 expect(w.place(1,0)).toBe(false)
 expect(w.view.gold).toBe(145)
 w.sell(0);w.sell(0)
 expect(w.view.gold).toBe(183)
})
it('starts only with attack, honors 5+2 and excludes debug progress',()=>{
 const w=new Watch(full,readMastery(),0,true,30)
 expect(w.place(0,8)).toBe(true)
 expect(w.launch()).toBe(false)
 expect(w.place(1,0)).toBe(true)
 for(const side of [0,1,0,1,0,0,0])expect(w.improve(1,side)).toBe(true)
 expect(w.improve(1,1)).toBe(false)
 expect(w.launch()).toBe(true)
 w.view.phase='won'
 expect(record(readMastery(),w)).toBe(false)
 expect(()=>new Watch(full,readMastery(),0,false,10)).toThrow()
})
it('allows 18 points, no repeats and rejects invalid allocations',()=>{
 const m=readMastery()
 for(const mode of [0,1] as const){
  const w=new Watch(full,m,mode)
  w.view.phase='won'
  expect(record(m,w)).toBe(true)
  expect(record(m,w)).toBe(false)
 }
 expect(spare(m)).toBe(18)
 expect(learn(m,1)).toBe(false)
 for(const i of [0,0,1])expect(learn(m,i)).toBe(true)
 expect(spare(readMastery(m))).toBe(15)
 expect(readMastery({...m,ranks:Array(9).fill(3)}).ranks).toEqual(Array(9).fill(0))
})
it('cycles every defender on each boss wave with both specializations',()=>{
 expect(watchWaves).toHaveLength(30)
 for(const wave of [10,20,30])for(const h of full)for(const side of [0,1]){
  const w=new Watch(full,readMastery(),0,true,wave)
  expect(w.place(2,h.i)).toBe(true)
  if(passive(h.i))w.place(0,0)
  for(let i=0;i<5;i++)expect(w.improve(2,side)).toBe(true)
  expect(w.launch()).toBe(true)
  let boss=0
  for(let t=0;t<3500&&w.view.phase==='fight';t++){
   w.step()
   const q=w.view.enemies.find(e=>e.brood)
   if(q)boss=q.elite??6
  }
  expect(boss).toBe(wave===10?3:wave===20?5:6)
  expect(['won','lost','ready']).toContain(w.view.phase)
  expect(w.world.units[2]?.damage).toBeGreaterThanOrEqual(0)
 }
},90000)
it('gives a mixed roster a real advantage against the final boss',()=>{
 const m=readMastery({best:[22,0],ranks:[3,0,0,3,2,3,0,0,0]})
 function play(ids:number[]){
  const w=new Watch(full,m)
  const pads=[0,2,1,3,4,5,6,7,8,9]
  for(let i=1;i<=30;i++){
   for(const p of pads)w.place(p,ids[p])
   if(i>=3)for(const p of pads){
    const h=w.world.units[p]
    if(h&&h.l[0]<5)w.improve(p,0)
    else if(h&&i>=10&&h.l[1]<2)w.improve(p,1)
   }
   expect(w.launch()).toBe(true)
   for(let t=0;t<6500&&w.view.phase==='fight';t++)w.step()
   if(w.view.phase==='lost')break
  }
  return w
 }
 const low=play([10,40,20,14,21,26,10,20,14,40])
 expect(low.view.wave).toBe(30)
 expect(low.view.phase).toBe('lost')
 const mixed=play([10,40,5,14,21,26,9,20,1,40])
 expect(mixed.view.phase).toBe('won')
 expect(mixed.view.lives).toBeGreaterThan(0)
},30000)
it('scales health by campaign stage but preserves starting budget and 30 waves',()=>{
 const first=new Watch(full,readMastery())
 const last=new Watch(full,readMastery(),0,false,1,96)
 expect(last.view.gold).toBe(first.view.gold)
 for(const w of [first,last]){expect(w.place(0,0)).toBe(true);expect(w.launch()).toBe(true);w.step()}
 expect(last.view.enemies[0].max).toBeGreaterThan(first.view.enemies[0].max)
})
it('resumes graph references and deterministic combat on the same tick',()=>{
 const w=new Watch(full,readMastery(),1,false,1,96)
 w.world.gold=1500
 for(const [p,i] of [2,3,6,27,5,39,7,40].entries())expect(w.place(p,i)).toBe(true)
 expect(w.launch()).toBe(true)
 for(let t=0;t<120;t++)w.step()
 const saved=w.checkpoint(),r=Watch.resume(saved,full,96)
 expect(r.view.tick).toBe(w.view.tick)
 expect(r.view.gold).toBe(w.view.gold)
 expect(r.checkpoint()).toBe(saved)
 for(let t=0;t<400;t++){w.step();r.step()}
 expect(r.checkpoint()).toBe(w.checkpoint())
 expect(()=>Watch.resume(saved,full,1)).toThrow()
 expect(()=>Watch.resume(saved,[],96)).toThrow()
 expect(()=>new Watch(full,readMastery(),0,true,10).checkpoint()).toThrow()
})

it('animates Shana from real attacks without altering the watch or classic skill IDs',()=>{
 const shana=full.find(h=>h.name==='Шана')!
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(shana.skill).toBe(-1)
 expect(rosterSheet(shana.i)).toBeTruthy()
 expect(rosterSheet(0)).toBeUndefined()
 expect(w.place(2,shana.i)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){shots++;expect(pose.frame).toBe(3)}
  expect([-1,1]).toContain(pose.side)
 }
 expect(shots).toBeGreaterThan(1)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Enni gestures to the closest eligible ally only and never shoots',()=>{
 const w=new Watch(full,readMastery(),0,true,1),motion=rosterMotion()
 const id=full.find(h=>h.name==='Энни')!.i
 expect(w.place(1,id)).toBe(true)
 expect(w.place(9,10)).toBe(true)
 expect(w.place(0,37)).toBe(true)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 for(let i=0;i<10;i++)w.step()
 expect(w.nearestAlly(1)).toBe(-1)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.place(2,0)).toBe(true)
 expect(motion.pose(w,1)?.side).toBe(1)
 w.sell(0)
 expect(w.place(0,10)).toBe(true)
 const frames=new Set<number>()
 for(let i=0;i<80;i++){
  w.step()
  const pose=motion.pose(w,1)!
  expect(pose.side).toBe(-1)
  frames.add(pose.frame)
 }
 expect(frames.size).toBe(8)
 expect(w.world.units[1]?.shots).toBe(0)
 expect(w.world.units[1]?.damage).toBe(0)
})
it('Della gestures to two range recipients without dealing damage',()=>{
 const w=new Watch(full,readMastery(),0,true,1),motion=rosterMotion()
 const id=full.find(h=>h.name==='Делла')!.i
 expect(rosterSheet(id)).toBeTruthy()
 expect(w.place(1,id)).toBe(true)
 expect(w.place(9,10)).toBe(true)
 expect(w.launch()).toBe(true)
 for(let i=0;i<10;i++)w.step()
 expect(w.nearestAlly(1)).toBe(-1)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.place(0,0)).toBe(true)
 expect(w.place(2,10)).toBe(true)
 expect(w.nearestAlly(1,0)).toBe(0)
 expect(w.nearestAlly(1,1)).toBe(2)
 expect(w.nearestAlly(1,2)).toBe(0)
 const frames=new Set<number>(),sides=new Set<number>()
 for(let i=0;i<160;i++){
  w.step()
  const pose=motion.pose(w,1)!
  frames.add(pose.frame);sides.add(pose.side)
 }
 expect(frames.size).toBe(8)
 expect(sides.size).toBe(2)
 expect(w.world.units[1]?.shots).toBe(0)
 expect(w.world.units[1]?.damage).toBe(0)
})
it('animates Agata on actual poison throws, with all eight frames and no extra attacks',()=>{
 const agata=full.find(h=>h.name==='Агата')!
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(agata.i)).toBeTruthy()
 expect(w.place(2,agata.i)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0,poisoned=false
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const line=w.world.lines.find(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   if(line)expect(pose.side).toBe(line.tx!<pads[2].x?-1:1)
   if(w.world.enemies.some(q=>'venom' in q&&typeof q.venom==='number'&&q.venom>0))poisoned=true
  }
 }
 expect(shots).toBeGreaterThan(1)
 expect(poisoned).toBe(true)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Roni animates once on a real repair, never on enemy proximity, and resumes safely',()=>{
 const w=new Watch(full,readMastery()),motion=rosterMotion()
 const id=full.find(h=>h.name==='Рони')!.i
 expect(rosterSheet(id)).toBeTruthy()
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,id)).toBe(true)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 for(let i=0;i<180;i++){w.step();expect(motion.pose(w,1)?.frame).toBe(0)}
 expect(w.world.units[1]?.repairAt).toBeUndefined()
 w.world.lives=19
 w.step()
 expect(w.world.lives).toBe(20)
 expect(w.world.units[1]?.repairAt).toBe(w.world.clock)
 const frames=new Set<number>()
 for(let i=0;i<24;i++){
  const p=w.world.units[1]!,before=w.checkpoint()
  frames.add(motion.pose(w,1)!.frame)
  expect(w.checkpoint()).toBe(before)
  expect(p.shots).toBe(0);expect(p.damage).toBe(0)
  if(i===10){
   const restored=Watch.resume(before,full,1)
   expect(rosterMotion().pose(restored,1)?.frame).toBe(3)
  }
  w.step()
 }
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
 expect(motion.pose(w,1)?.frame).toBe(0)
 w.world.lives=18
 w.step()
 expect(w.world.lives).toBe(18)
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('repair gesture finishes in the break without replaying on the next wave',()=>{
 const w=new Watch(full,readMastery(),0,true,1)
 let beat=0
 const motion=rosterMotion(()=>beat)
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,68)).toBe(true)
 expect(w.launch()).toBe(true)
 w.world.lives=19;w.step()
 expect(w.world.lives).toBe(20)
 // A last-enemy leak can end the wave on the same simulation tick.
 w.world.phase='ready'
 for(beat=0;beat<8;beat++)expect(motion.pose(w,1)?.frame).toBe(beat)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 w.step()
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Bonita animates each throw without modifying fifth-shot control',()=>{
 const bonita=full.find(h=>h.name==='Бонита')!
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(bonita.i)).toBeTruthy()
 expect(w.place(2,bonita.i)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0,stuns=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const line=w.world.lines.find(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   if(line)expect(pose.side).toBe(line.tx!<pads[2].x?-1:1)
   if(w.world.enemies.some(q=>q.stop===7)){stuns++;expect(p.shots%5).toBe(0)}
  }
 }
 expect(shots).toBeGreaterThanOrEqual(5)
 expect(stuns).toBeGreaterThan(0)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Lianna plays a payout gesture in the wave break only for actual awarded gold',()=>{
 const w=new Watch(full,readMastery()),id=full.find(h=>h.name==='Лианна')!.i
 let beat=0
 const motion=rosterMotion(()=>beat)
 expect(rosterSheet(id)).toBeTruthy()
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,id)).toBe(true)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 for(let i=0;i<10;i++){w.step();expect(motion.pose(w,1)?.frame).toBe(0)}
 expect(w.world.units[1]?.goldAt).toBeUndefined()
 // Resolve the remaining spawns as cleared, so endWave performs the real payout.
 w.world.enemies=[];w.world.spawn=watchWaves[0].length
 const before=w.world.gold
 w.step()
 expect(w.view.phase).toBe('ready')
 expect(w.world.gold-before).toBe(21) // 18 standard + 3 from Lianna
 expect(w.world.units[1]?.goldAt).toBe(w.world.clock)
 expect(w.world.units[1]?.shots).toBe(0)
 for(beat=0;beat<8;beat++){
  const snapshot=w.checkpoint()
  expect(motion.pose(w,1)?.frame).toBe(beat)
  expect(w.checkpoint()).toBe(snapshot)
 }
 expect(motion.pose(w,1)?.frame).toBe(0)
 const earned=w.world.gold
 expect(w.launch()).toBe(true)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.world.gold).toBe(earned)
 // Next wave produces a fresh event, not a replay of the first reward.
 w.world.enemies=[];w.world.spawn=watchWaves[1].length
 w.step()
 expect(w.world.gold-earned).toBe(21)
 expect(motion.pose(w,1)?.frame).toBe(0)
 beat++
 expect(motion.pose(w,1)?.frame).toBe(1)
})
it('Lianna stays idle when the reward cap or late deployment prevents a payout',()=>{
 for(const late of [false,true]){
  const w=new Watch(full,readMastery(),0,true,1),motion=rosterMotion()
  expect(w.place(0,10)).toBe(true)
  if(!late)expect(w.place(1,36)).toBe(true)
  expect(w.launch()).toBe(true)
  if(late)expect(w.place(1,36)).toBe(true)
  else w.world.bonus=30
  w.world.enemies=[];w.world.spawn=watchWaves[0].length
  const before=w.world.gold
  w.step()
  expect(w.world.gold-before).toBe(18)
  expect(w.world.units[1]?.goldAt).toBeUndefined()
  expect(motion.pose(w,1)?.frame).toBe(0)
 }
})
it('Sevra has a fast complete throw cycle with release on the actual shot',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(20)).toBeTruthy()
 expect(w.place(2,20)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const line=w.world.lines.find(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   if(line)expect(pose.side).toBe(line.tx!<pads[2].x?-1:1)
  }
 }
 expect(shots).toBeGreaterThan(5)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Sevra winds up toward the fast target rather than an ordinary leading bug',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(2,20)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const e=w.world.enemies[0]!,pad=pads[2],p=w.world.units[2]!
 w.world.enemies=[{...e,k:0,x:pad.x-100,y:pad.y},{...e,k:1,x:pad.x+100,y:pad.y}]
 p.wait=4;p.last=-100000
 expect(motion.pose(w,2)).toMatchObject({frame:1,side:1})
 p.wait=2
 expect(motion.pose(w,2)).toMatchObject({frame:2,side:1})
 w.world.enemies[1].x=pad.x+1000
 expect(motion.pose(w,2)).toMatchObject({frame:2,side:-1})
})
it('Velma plays the net throw on the real multi-target control attack',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(21)).toBeTruthy()
 expect(w.place(2,21)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0,multi=0,controlled=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const lines=w.world.lines.filter(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   expect(lines.length).toBeLessThanOrEqual(2)
   if(lines[0])expect(pose.side).toBe(lines[0].tx!<pads[2].x?-1:1)
   if(lines.length===2)multi++
   if(w.world.enemies.some(e=>e.stop===10))controlled++
  }
 }
 expect(shots).toBeGreaterThan(2)
 expect(multi).toBeGreaterThan(0)
 expect(controlled).toBeGreaterThan(0)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Rivena synchronizes her magnet impulse to real attacks',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(22)).toBeTruthy()
 expect(w.place(2,22)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const line=w.world.lines.find(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   if(line)expect(pose.side).toBe(line.tx!<pads[2].x?-1:1)
  }
 }
 expect(shots).toBeGreaterThan(5)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Rivena prepares the magnet toward a living armored bug within attack range',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(2,22)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const e=w.world.enemies[0]!,pad=pads[2],p=w.world.units[2]!
 w.world.enemies=[{...e,k:0,x:pad.x-100,y:pad.y},{...e,k:2,x:pad.x+100,y:pad.y}]
 p.wait=4;p.last=-100000
 expect(motion.pose(w,2)).toMatchObject({frame:1,side:1})
 p.wait=2
 expect(motion.pose(w,2)).toMatchObject({frame:2,side:1})
 w.world.enemies[1].hp=0
 expect(motion.pose(w,2)).toMatchObject({frame:2,side:-1})
})
it('Silva casts on actual three-target waves and preserves the wet status upgrade',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(26)).toBeTruthy()
 expect(w.place(2,26)).toBe(true)
 expect(w.improve(2,1)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0,multi=0,wet=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const lines=w.world.lines.filter(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   expect(lines.length).toBeLessThanOrEqual(3)
   if(lines[0])expect(pose.side).toBe(lines[0].tx!<pads[2].x?-1:1)
   if(lines.length===3)multi++
   if(w.world.enemies.some(e=>e.wet===60))wet++
  }
 }
 expect(shots).toBeGreaterThan(2)
 expect(multi).toBeGreaterThan(0)
 expect(wet).toBeGreaterThan(0)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Brina aligns the lens shot to the real sniper attack',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(14)).toBeTruthy()
 expect(w.place(2,14)).toBe(true)
 expect(motion.pose(w,2)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 const frames=new Set<number>();let shots=0
 for(let t=0;t<1600&&w.view.phase==='fight';t++){
  w.step()
  const p=w.world.units[2]!,before=[p.last,p.wait,p.shots,p.damage],pose=motion.pose(w,2)!
  expect([p.last,p.wait,p.shots,p.damage]).toEqual(before)
  frames.add(pose.frame)
  if(p.last===w.world.t){
   shots++
   expect(pose.frame).toBe(3)
   const line=w.world.lines.find(l=>l.age===0&&l.x===pads[2].x&&l.y===pads[2].y-50&&l.tx!==undefined)
   if(line)expect(pose.side).toBe(line.tx!<pads[2].x?-1:1)
  }
 }
 expect(shots).toBeGreaterThan(5)
 expect([...frames].sort()).toEqual([0,1,2,3,4,5,6,7])
})
it('Brina prepares to target greatest maximum health, ignoring dead and out-of-range bugs',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(2,14)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const e=w.world.enemies[0]!,pad=pads[2],p=w.world.units[2]!
 w.world.enemies=[{...e,max:150,hp:150,x:pad.x-100,y:pad.y},{...e,max:800,hp:20,x:pad.x+100,y:pad.y},{...e,max:1000,hp:1000,x:pad.x-2000,y:pad.y},{...e,max:2000,hp:0,x:pad.x-100,y:pad.y}]
 p.wait=4;p.last=-100000
 expect(motion.pose(w,2)).toMatchObject({frame:1,side:1})
 p.wait=2
 expect(motion.pose(w,2)).toMatchObject({frame:2,side:1})
 w.world.enemies[1].hp=0
 expect(motion.pose(w,2)).toMatchObject({frame:2,side:-1})
})
it('Lissa gestures toward a real cleansed ally, never toward nearby bugs',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(46)).toBeTruthy()
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,46)).toBe(true)
 expect(w.place(2,20)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,ally=w.world.units[0]!
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(p.cleanAt).toBeUndefined()
 ally.acid=90
 w.step()
 expect(ally.acid).toBe(0)
 expect(p.cleanAt).toBe(w.world.clock)
 expect(p.cleanTo).toBe(0)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let tick=1;tick<=15;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===15?0:3+Math.floor(tick/3))
 }
 expect(p.shots).toBe(0)
 expect(p.damage).toBe(0)
 // A second sick ally during cooldown is not cleansed and does not replay.
 w.world.units[2]!.acid=90
 w.step()
 expect(w.world.units[2]!.acid).toBeGreaterThan(0)
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Lissa tea aura alternates gestures only among its actual upgraded recipients',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,46)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.place(0,10)).toBe(true)
 expect(w.place(2,20)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 expect(w.world.units[0]).toMatchObject({tea:.12})
 expect(w.world.units[2]).toMatchObject({tea:.12})
 expect(w.nearestAlly(1,0)).toBe(0)
 expect(w.nearestAlly(1,1)).toBe(2)
 w.world.t=9
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 w.world.t=89
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 w.sell(0);w.sell(2)
 expect(motion.pose(w,1)?.frame).toBe(0)
})

it('Yasna gestures only for actual cleansing, facing the protected ally',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(67)).toBeTruthy()
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,67)).toBe(true)
 expect(w.place(2,20)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,ally=w.world.units[0]!
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(p.cleanAt).toBeUndefined()
 ally.acid=90
 w.step()
 expect(ally.acid).toBe(0)
 expect(p.cleanAt).toBe(w.world.clock)
 expect(p.cleanTo).toBe(0)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let tick=1;tick<=15;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===15?0:3+Math.floor(tick/3))
 }
 expect(p.shots).toBe(0)
 expect(p.damage).toBe(0)
 w.world.units[2]!.acid=90
 w.step()
 expect(w.world.units[2]!.acid).toBeGreaterThan(0)
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Yasna gestures when her upgraded protection blocks a real acid spit',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,67)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!
 q.k=4;q.x=pads[0].x;q.y=pads[0].y;q.hp=q.max=1000
 w.world.t=59
 w.step()
 expect(w.world.units[0]).toMatchObject({spared:1,acid:0})
 expect(p.cleanAt).toBe(w.world.clock)
 expect(p.cleanTo).toBe(0)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
})
it('Melissa throws toward the actual pot even with no bugs in range',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(16)).toBeTruthy()
 expect(w.place(9,16)).toBe(true)
 expect(motion.pose(w,9)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 expect(w.world.enemies).toHaveLength(0)
 const p=w.world.units[9]!
 const aim=w.honeyAim(9)
 expect(aim).toBeDefined()
 expect(motion.pose(w,9)).toMatchObject({frame:2,side:aim!<pads[9].x?-1:1})
 w.step()
 expect(w.world.traps).toHaveLength(1)
 expect(p.trapAt).toBe(w.world.clock)
 expect(p.trapX).toBe(w.world.traps[0].x)
 expect(motion.pose(w,9)).toMatchObject({frame:3,side:p.trapX!<pads[9].x?-1:1})
 for(let tick=1;tick<=10;tick++){
  w.step()
  expect(motion.pose(w,9)?.frame).toBe(tick===10?0:3+Math.floor(tick/2))
 }
 expect(p.damage).toBe(0)
 p.wait=5
 expect(motion.pose(w,9)?.frame).toBe(1)
 p.wait=2
 expect(motion.pose(w,9)?.frame).toBe(2)
})
it('Melissa does not throw a phantom pot when her trap slots are full',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(9,16)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[9]!,at=p.trapAt
 for(let i=0;i<10;i++)w.step()
 const trap=w.world.traps[0]!
 w.world.traps=Array.from({length:8},()=>({...trap}))
 p.wait=1
 expect(w.honeyAim(9)).toBeUndefined()
 expect(motion.pose(w,9)?.frame).toBe(0)
 w.step()
 expect(w.world.traps).toHaveLength(8)
 expect(p.trapAt).toBe(at)
 expect(motion.pose(w,9)?.frame).toBe(0)
})
it('Tasya wakes and swings toward the actual target, even after a kill or when the line pool is full',()=>{
 for(const side of [-1,1]){
  const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
  expect(rosterSheet(35)).toBeTruthy()
  expect(w.place(1,35)).toBe(true)
  expect(w.improve(1,0)).toBe(true)
  expect(w.launch()).toBe(true)
  w.step()
  const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
  const d=Array.from({length:Math.floor(end/10)},(_,i)=>i*10).find(d=>{
   const pt=onRoad(d)
   return (pt.x-pad.x)*side>50&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280
  })!
  expect(d).toBeDefined()
  Object.assign(q,onRoad(d),{d,hp:1,shield:0})
  p.wait=5
  expect(motion.pose(w,1)).toMatchObject({frame:1,side})
  p.wait=1
  expect(motion.pose(w,1)).toMatchObject({frame:2,side})
  w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
  w.step()
  expect(p.last).toBe(w.world.t)
  expect(q.hp).toBeLessThanOrEqual(0)
  expect(p.damage).toBeGreaterThan(0)
  expect(w.world.lines.every(l=>l.x===0)).toBe(true)
  expect(motion.pose(w,1)).toMatchObject({frame:3,side})
  for(let tick=1;tick<=9;tick++){
   w.step()
   expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
  }
 }
})
it('Tasya does not wind up for dead or out-of-range bugs',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,35)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 q.x=pad.x+w.range(35,p)+20;q.y=pad.y
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Niveya aims bell at a real caster and synchronizes the special pulse even with no free line slots',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(69)).toBeTruthy()
 expect(w.place(1,69)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.place(0,10)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 w.world.units[0]!.wait=1000
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const normal={...q,...onRoad(left),d:left,k:0,hp:500,max:500,shield:0}
 const caster={...q,...onRoad(right),d:right,k:4,id:q.id+1000,hp:1,max:500,shield:0}
 w.world.enemies=[normal,caster]
 p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 expect(p.last).toBe(w.world.t)
 expect(caster.hp).toBeLessThanOrEqual(0)
 expect(caster).toMatchObject({mute:w.world.clock+30})
 expect(normal).toMatchObject({hp:500,frost:.85})
 expect(w.world.units[0]).toMatchObject({ward:w.world.clock+60})
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 for(let tick=1;tick<=9;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
 }
 // The special is cooling down, but a normal shot still rings toward its real target.
 Object.assign(normal,onRoad(left),{d:left})
 w.world.enemies=[normal]
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:-1})
 w.step()
 expect(normal.hp).toBeLessThan(500)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
})
it('Niveya ignores dead and out-of-range casters during bell wind-up',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,69)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(69,p)+20,y:pad.y,k:4})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Eliria throws toward the first target, not the ricochet, even with a full line pool',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(41)).toBeTruthy()
 expect(w.place(1,41)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const first={...q,...onRoad(left),d:left,k:0,hp:500,max:500,shield:0}
 const second={...q,...onRoad(right),d:right,k:0,id:q.id+1000,hp:500,max:500,shield:0}
 w.world.enemies=[first,second]
 p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:-1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:-1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 expect(p.last).toBe(w.world.t)
 expect(first.hp).toBeLessThan(465)
 expect(second.hp).toBeLessThan(500)
 expect(second.frost).toBe(.85)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let tick=1;tick<=9;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
 }
})
it('Eliria ignores dead and out-of-range targets during pollen wind-up',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,41)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(41,p)+20,y:pad.y})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Ruta throws the harpoon at the first bug, preserving anchor and pierce with the line pool full',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(31)).toBeTruthy()
 expect(w.place(1,31)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const first={...q,...onRoad(left),d:left,k:0,hp:1,max:500,shield:0,guard:0,stop:0}
 const second={...q,...onRoad(right),d:right,k:0,id:q.id+1000,hp:500,max:500,shield:0}
 w.world.enemies=[first,second]
 p.shots=3;p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:-1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:-1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 expect(p.last).toBe(w.world.t)
 expect(first.hp).toBeLessThanOrEqual(0)
 expect(first.stop).toBeGreaterThan(0)
 expect(second.hp).toBeLessThan(500)
 expect(second.strip).toBe(.25)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let tick=1;tick<=9;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
 }
 // The next throw can face the remaining target on the other side.
 Object.assign(second,onRoad(right),{d:right})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
 w.step()
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
})
it('Ruta ignores dead and out-of-range bugs during harpoon wind-up',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,31)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(31,p)+20,y:pad.y})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Niksa aims first at a caster, then a shielded bug, even with no free line slots',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(50)).toBeTruthy()
 expect(w.place(1,50)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const shielded={...q,...onRoad(left),d:left,k:0,hp:500,max:500,shield:1}
 const caster={...q,...onRoad(right),d:right,k:4,id:q.id+1000,hp:1,max:500,shield:0}
 w.world.enemies=[shielded,caster]
 p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 expect(p.last).toBe(w.world.t)
 expect(caster.hp).toBeLessThanOrEqual(0)
 expect(caster.mute).toBe(w.world.clock+24)
 expect(shielded.hp).toBe(500)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 for(let tick=1;tick<=9;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
 }
 Object.assign(shielded,onRoad(right),{d:right,shield:1})
 const ordinary={...q,...onRoad(left),d:left,k:0,hp:500,max:500,shield:0,id:q.id+2000}
 const splash={...q,...onRoad(right+10),d:right+10,k:0,hp:500,max:500,shield:0,id:q.id+2001}
 w.world.enemies=[ordinary,splash,shielded]
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
 w.step()
 expect(shielded.shield).toBe(0)
 expect(shielded.hp).toBeLessThan(500)
 expect(splash.hp).toBeLessThan(500)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
})
it('Niksa ignores dead and out-of-range casters and shields during wind-up',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,50)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(50,p)+20,y:pad.y,k:4,shield:10})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Freya gestures on actual new marks and stays idle during an unchanged aura',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(51)).toBeTruthy()
 expect(w.place(1,51)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.place(0,10)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 w.world.units[0]!.wait=1000
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const first={...q,...onRoad(left),d:left,k:0,hp:500,max:500,shield:0,stop:100}
 const second={...q,...onRoad(right),d:right,k:0,id:q.id+1000,hp:500,max:500,shield:0,stop:100}
 w.world.enemies=[first]
 w.step()
 expect(first).toMatchObject({hp:500,marked:1.15})
 expect(p.markAt).toBe(w.world.clock)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 const at=p.markAt
 for(let tick=1;tick<=15;tick++){
  w.step()
  expect(p.markAt).toBe(at)
  expect(motion.pose(w,1)?.frame).toBe(tick===15?0:3+Math.floor(tick/3))
 }
 // A new secondary gets the actual aura and drives a new gesture.
 w.world.enemies=[first,second]
 w.step()
 expect(second).toMatchObject({hp:500,marked:1.08})
 expect(p.markAt).toBe(w.world.clock)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 first.hp=0
 w.step()
 expect(second).toMatchObject({hp:500,marked:1.15})
 expect(p.markAt).toBe(w.world.clock)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 expect(p.shots).toBe(0)
 expect(p.damage).toBe(0)
 expect(w.world.lines).toHaveLength(0)
})
it('Freya never gestures from enemy proximity alone or in preparation',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,51)).toBe(true)
 expect(w.place(0,10)).toBe(true)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 Object.assign(q,{x:pad.x-100,y:pad.y,hp:0})
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(p.markAt).toBeUndefined()
})
it('Brida places and animates a real snare on either side even if it triggers instantly',()=>{
 for(const side of [-1,1]){
  const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
  expect(rosterSheet(52)).toBeTruthy()
  expect(w.place(1,52)).toBe(true)
  expect(w.improve(1,0)).toBe(true)
  expect(w.launch()).toBe(true)
  w.step()
  const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
  const d=Array.from({length:Math.floor(end/10)},(_,i)=>i*10).find(d=>{
   const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<250
  })!
  expect(d).toBeDefined()
  Object.assign(q,onRoad(d),{d,k:0,hp:500,max:500,shield:0,stop:100,guard:0})
  p.wait=5
  const aim=w.bridaAim(1)
  expect(aim).toBeDefined()
  expect(motion.pose(w,1)).toMatchObject({frame:1,side})
  p.wait=1
  expect(motion.pose(w,1)).toMatchObject({frame:2,side})
  w.step()
  expect(p.trapAt).toBe(w.world.clock)
  expect(p.trapX).toBe(aim)
  expect(q.hp).toBeLessThan(500)
  expect(q.guard).toBeGreaterThan(0)
  expect(w.world.traps).toHaveLength(0)
  expect(motion.pose(w,1)).toMatchObject({frame:3,side})
  for(let tick=1;tick<=10;tick++){
   w.step()
   expect(motion.pose(w,1)?.frame).toBe(tick===10?0:3+Math.floor(tick/2))
  }
 }
})
it('Brida respects the real snare limit, ignores miniature snares, and never throws without a target',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,52)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const d=Array.from({length:Math.floor(end/10)},(_,i)=>i*10).find(d=>{
  const pt=onRoad(d);return pt.x-pad.x>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<250
 })!
 Object.assign(q,onRoad(d),{d,k:0,hp:500,max:500,shield:0,stop:100})
 const remoteTrap={...onRoad(end-1),d:end-1,u:p}
 w.world.traps=Array.from({length:2},()=>({...remoteTrap}))
 p.wait=1
 expect(w.bridaAim(1)).toBeUndefined()
 expect(motion.pose(w,1)?.frame).toBe(0)
 w.step()
 expect(p.trapAt).toBeUndefined()
 expect(w.world.traps).toHaveLength(2)
 // Keep one ordinary and one miniature snare: this leaves an ordinary slot free.
 w.world.traps=[remoteTrap,{...remoteTrap,mini:true} as typeof remoteTrap]
 p.wait=1
 expect(w.bridaAim(1)).toBeDefined()
 expect(motion.pose(w,1)?.frame).toBe(2)
 w.step()
 expect(p.trapAt).toBe(w.world.clock)
 expect(motion.pose(w,1)?.frame).toBe(3)
 for(let i=0;i<10;i++)w.step()
 p.wait=1
 q.x=pad.x+w.range(52,p)+20;q.y=pad.y
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Estel aligns the sabre with the first actual target, including carousel attacks with a full line pool',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(32)).toBeTruthy()
 expect(w.place(1,32)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const first={...q,...onRoad(left),d:left,k:0,hp:1,max:500,shield:0,guard:0,stop:100}
 const others=Array.from({length:5},(_,i)=>({...q,...onRoad(right),d:right,k:0,id:q.id+1000+i,hp:500,max:500,shield:0,guard:0,stop:100}))
 w.world.enemies=[first,...others]
 p.shots=3;p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:-1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:-1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 expect(p.last).toBe(w.world.t)
 expect(p.shots).toBe(4)
 expect(first.hp).toBeLessThanOrEqual(0)
 expect(others.every(q=>q.hp<500)).toBe(true)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let tick=1;tick<=9;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
 }
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
 w.step()
 expect(p.shots).toBe(5)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
})
it('Estel stays idle without a living bug within actual sabre range',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,32)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(32,p)+20,y:pad.y})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Safira aims by health fraction, executes the weakest bug and applies bleeding even when the line pool is full',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(13)).toBeTruthy()
 expect(w.place(1,13)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,0)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 // First bug has lower absolute HP, but the second has lower relative HP.
 const first={...q,...onRoad(left),d:left,k:0,hp:120,max:300,shield:0,guard:0,stop:100}
 const second={...q,...onRoad(right),d:right,k:0,id:q.id+1000,hp:140,max:1200,shield:0,guard:0,stop:100}
 w.world.enemies=[first,second]
 p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 expect(p.last).toBe(w.world.t)
 expect(first.hp).toBe(120)
 expect(second.hp).toBeLessThanOrEqual(0)
 expect(second.bleed).toBeGreaterThan(0)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 for(let tick=1;tick<=9;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===9?0:3+Math.floor(tick/2))
 }
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:-1})
 w.step()
 expect(first.hp).toBeLessThan(120)
 expect(first.bleed).toBeGreaterThan(0)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
})
it('Safira does not aim at dead or out-of-range bugs and resolves equal fractions in engine order',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,13)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(13,p)+20,y:pad.y,hp:1,max:100})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
 const first={...q,x:pad.x+100,hp:200,max:400}
 const second={...q,x:pad.x-100,id:q.id+1000,hp:100,max:200}
 w.world.enemies=[first,second]
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:1})
})
it('Maren plays the true acoustic pulse and both delayed resonances without relying on the effect pool',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(53)).toBeTruthy()
 expect(w.place(1,53)).toBe(true)
 w.world.gold=2000
 expect(w.improve(1,0)).toBe(true)
 for(let i=0;i<4;i++)expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,pad=pads[1],q=w.world.enemies[0]!
 const samples=Array.from({length:Math.floor(end/10)},(_,i)=>i*10)
 const eligible=(d:number,side:number)=>{const pt=onRoad(d);return (pt.x-pad.x)*side>70&&Math.hypot(pt.x-pad.x,pt.y-pad.y)<280}
 const right=samples.find(d=>eligible(d,1))!,left=samples.slice().reverse().find(d=>eligible(d,-1))!
 expect(left).toBeGreaterThan(right)
 const first={...q,...onRoad(left),d:left,k:4,hp:1000,max:1000,shield:0,guard:0,stop:100}
 const second={...q,...onRoad(right),d:right,k:0,id:q.id+1000,hp:1000,max:1000,shield:0,guard:0,stop:100}
 w.world.enemies=[first,second]
 p.wait=5
 expect(motion.pose(w,1)).toMatchObject({frame:1,side:-1})
 p.wait=1
 expect(motion.pose(w,1)).toMatchObject({frame:2,side:-1})
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 w.step()
 const at=w.world.clock
 expect(p.pulseAt).toBe(at)
 expect(p.shots).toBe(1)
 expect(first.hp).toBeLessThan(1000)
 expect(second.hp).toBeLessThan(1000)
 expect(first.mute).toBeGreaterThan(at)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let i=1;i<=19;i++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(i<10?3+Math.floor(i/2):0)
 }
 first.hp=0
 const hp=second.hp
 w.step()
 expect(p.pulseAt).toBe(at+20)
 expect(p.shots).toBe(1)
 expect(second.hp).toBeLessThan(hp)
 expect(second.crack).toBeGreaterThan(0)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 for(let i=1;i<=19;i++)w.step()
 second.hp=0
 // No living target required for a previously scheduled resonance.
 w.step()
 expect(p.pulseAt).toBe(at+40)
 expect(p.shots).toBe(1)
 expect(motion.pose(w,1)?.frame).toBe(3)
})
it('Maren stays idle without eligible targets, and new waves clear the previous pulse gesture',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(1,53)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,q=w.world.enemies[0]!,pad=pads[1]
 p.wait=2
 Object.assign(q,{x:pad.x+w.range(53,p)+20,y:pad.y})
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pad.x-100;q.hp=0
 expect(motion.pose(w,1)?.frame).toBe(0)
 p.pulseAt=w.world.clock;p.pulseX=pad.x-100
 w.world.phase='ready'
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true)
 expect(p.pulseAt).toBeUndefined()
})
it('Odetta gestures to all actual aura recipients in turn and never attacks',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(54)).toBeTruthy()
 expect(w.place(1,54)).toBe(true)
 expect(w.place(9,10)).toBe(true) // out of range
 expect(w.place(0,37)).toBe(true) // passive, not an aura recipient
 expect(w.launch()).toBe(true)
 w.step()
 expect(w.nearestAlly(1)).toBe(-1)
 expect(motion.pose(w,1)?.frame).toBe(0)
 w.sell(0)
 expect(w.place(0,0)).toBe(true)
 expect(w.place(2,20)).toBe(true)
 expect(w.place(4,14)).toBe(true)
 w.step()
 expect(w.world.units[0]).toMatchObject({ext:.06})
 expect(w.world.units[2]).toMatchObject({ext:.06})
 expect(w.world.units[4]).toMatchObject({ext:.06})
 expect(w.world.units[9]).toMatchObject({ext:0})
 expect(w.nearestAlly(1,0)).toBe(0)
 expect(w.nearestAlly(1,1)).toBe(2)
 expect(w.nearestAlly(1,2)).toBe(4)
 expect(w.nearestAlly(1,3)).toBe(0)
 const frames=new Set<number>()
 for(let tick=0;tick<24;tick++){
  w.world.t=tick
  const pose=motion.pose(w,1)!
  expect(pose.side).toBe(-1);frames.add(pose.frame)
 }
 expect(frames.size).toBe(8)
 w.world.t=89
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 w.world.t=169
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:1})
 expect(w.world.units[1]).toMatchObject({shots:0,damage:0})
 w.sell(0);w.sell(2);w.sell(4)
 expect(motion.pose(w,1)?.frame).toBe(0)
})
it('Viola animates on a real sixth shot repeat without depending on the capped beam pool',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(55)).toBeTruthy()
 expect(w.place(0,0)).toBe(true)
 expect(w.place(1,55)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,ally=w.world.units[0]!,q=w.world.enemies[0]!
 const point=Array.from({length:Math.floor(end/10)},(_,i)=>i*10).find(d=>{
  const pt=onRoad(d)
  return pt.x<pads[1].x&&Math.hypot(pt.x-pads[0].x,pt.y-pads[0].y)<220
 })!
 expect(point).toBeDefined()
 Object.assign(q,{...onRoad(point),d:point,k:0,hp:10000,max:10000,shield:0,guard:0,stop:100})
 w.world.enemies=[q]
 ally.shots=0
 for(let i=1;i<=5;i++){
  ally.wait=1;w.step()
  expect(ally.shots).toBe(i)
  expect(p.mirrorAt).toBeUndefined()
  expect(motion.pose(w,1)?.frame).toBe(0)
 }
 w.world.lines=Array.from({length:42},()=>({x:0,y:0,tx:1,ty:1,age:0,color:'#fff'}))
 ally.wait=1;w.step()
 expect(ally.shots).toBe(6)
 expect(p.mirrorAt).toBe(w.world.clock)
 expect(p.damage).toBeGreaterThan(0)
 expect(p.shots).toBe(0)
 expect(w.world.lines.every(l=>l.x===0)).toBe(true)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 for(let tick=1;tick<=15;tick++){
  w.step()
  expect(motion.pose(w,1)?.frame).toBe(tick===15?0:3+Math.floor(tick/3))
 }
 // If the original shot already kills its target, there is no real mirror hit.
 const at=p.mirrorAt
 Object.assign(q,{hp:1,stop:100})
 w.world.enemies=[q];ally.shots=11;ally.wait=1;w.step()
 expect(p.mirrorAt).toBe(at)
 w.world.phase='ready'
 expect(w.launch()).toBe(true)
 expect(p.mirrorAt).toBeUndefined()
})
it('Viola gestures when decoy prevents real acid, not during its cooldown',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(w.place(0,10)).toBe(true)
 expect(w.place(1,55)).toBe(true)
 expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.step()
 const p=w.world.units[1]!,ally=w.world.units[0]!,q=w.world.enemies[0]!
 q.k=4;q.x=pads[0].x;q.y=pads[0].y;q.hp=q.max=10000
 w.world.t=59
 w.step()
 expect(ally.acid).toBe(0)
 expect(p.mirrorAt).toBe(w.world.clock)
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 const at=p.mirrorAt
 for(let tick=0;tick<16;tick++)w.step()
 expect(motion.pose(w,1)?.frame).toBe(0)
 q.x=pads[0].x;q.y=pads[0].y
 w.world.t=119
 w.step()
 expect(p.mirrorAt).toBe(at)
 expect(ally.acid).toBeGreaterThan(0)
})
it('Sana gestures at actual gate recovery and shield gain, not a capped no-op',()=>{
 const build=(lives:number,rank:number,shield=0)=>{
  const w=new Watch(full,readMastery(),0,true,1)
  expect(w.place(0,0)).toBe(true);expect(w.place(1,56)).toBe(true)
  for(let i=0;i<rank;i++)expect(w.improve(1,0)).toBe(true)
  expect(w.launch()).toBe(true)
  w.world.lives=lives;w.world.shield=shield;w.world.t=201;w.world.spawn=watchWaves[0].length
  w.step()
  expect(w.world.phase).toBe('ready')
  return w
 }
 const w=build(19,0),p=w.world.units[1]!
 expect(w.world.lives).toBe(20);expect(p.repairAt).toBe(w.world.clock)
 let beat=0
 const motion=rosterMotion(()=>beat)
 for(beat=0;beat<8;beat++)expect(motion.pose(w,1)).toMatchObject({frame:beat,side:onRoad(end).x<pads[1].x?-1:1})
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.launch()).toBe(true);expect(p.repairAt).toBeUndefined()
 expect(build(20,0).world.units[1]?.repairAt).toBeUndefined()
 const shield=build(20,2);expect(shield.world.shield).toBe(1);expect(shield.world.units[1]?.repairAt).toBe(shield.world.clock)
 expect(build(20,2,1).world.units[1]?.repairAt).toBeUndefined()
})
it('Sana gestures only with active second wind and a combat ally in range',()=>{
 const w=new Watch(full,readMastery(),0,true,10),motion=rosterMotion()
 expect(rosterSheet(56)).toBeTruthy()
 expect(w.place(0,0)).toBe(true);expect(w.place(1,56)).toBe(true)
 expect(w.improve(1,1)).toBe(true);expect(w.improve(1,1)).toBe(true)
 expect(w.launch()).toBe(true)
 w.world.t=9;w.world.clock=9
 expect(motion.pose(w,1)?.frame).toBe(0)
 w.world.lives=9
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 w.world.lives=20;w.world.lastLeak=8
 expect(motion.pose(w,1)).toMatchObject({frame:3,side:-1})
 w.world.clock=88
 expect(motion.pose(w,1)?.frame).toBe(0)
 w.world.lives=9;w.sell(0)
 expect(motion.pose(w,1)?.frame).toBe(0)
 expect(w.world.units[1]).toMatchObject({shots:0,damage:0})
})
