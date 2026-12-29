import {it,expect,vi} from 'vitest'
import {launch,start,step} from '../src/modules/defense'
import {swarmLayer} from '../src/apps/game/defense/swarm'

it('uses one sprite blit per enemy, reuses tint strips and interpolates movement',()=>{
 const drawImage=vi.fn(),translate=vi.fn()
 const ctx={drawImage,translate,save(){},restore(){},beginPath(){},ellipse(){},fill(){},scale(){},rotate(){},fillRect(){}}
 const make=vi.fn(()=>({getContext:()=>({...ctx,drawImage:vi.fn()}),toDataURL:()=>''}))
 vi.stubGlobal('document',{createElement:make})
 try{
  const sheet={naturalHeight:1008} as HTMLImageElement
  const layer=swarmLayer(sheet),g=ctx as unknown as CanvasRenderingContext2D
  const b=start([])
  b.wave=12;launch(b)
  for(let i=0;i<240;i++)step(b)
  const count=b.enemies.length
  expect(count).toBe(24)
  const before=b.enemies,x=before[0].x
  layer.beforeStep(before);step(b);layer.afterStep(before,b.fx)
  layer.draw(g,16,b,.5)
  expect(translate.mock.calls[0][0]).toBeCloseTo((x+b.enemies[0].x)/2)
  expect(drawImage).toHaveBeenCalledTimes(count)
  expect(make).toHaveBeenCalledTimes(7)
  layer.afterStep(before,b.enemies.map(e=>({...e,ticks:10,value:1,kill:false})))
  layer.draw(g,16,b,.75)
  expect(make).toHaveBeenCalledTimes(7+new Set(b.enemies.map(e=>e.k)).size)
  expect(drawImage.mock.calls[count][0]).not.toBe(sheet)
  const allocated=make.mock.calls.length
  for(let i=0;i<20;i++)layer.draw(g,16,b,.8)
  expect(make).toHaveBeenCalledTimes(allocated)
  layer.reset()
  layer.draw(g,16,b,1)
  expect(drawImage.mock.calls.at(-1)?.[0]).toBe(sheet)
 }finally{vi.unstubAllGlobals()}
})
