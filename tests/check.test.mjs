import {it,expect} from 'vitest'
import {check} from '../scripts/check.mjs'
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
it('rejects an intentional cross-module dependency',()=>{
 const root=mkdtempSync(tmpdir()+'/idle-')
 try{
  for(const m of ['a','b']){
   mkdirSync(root+'/modules/'+m,{recursive:true})
   writeFileSync(root+'/modules/'+m+'/index.ts','export const x=1')
  }
  check(root)
  writeFileSync(root+'/modules/a/index.ts',"import {x} from '../b'")
  expect(()=>check(root)).toThrow(/boundary/)
 }finally{rmSync(root,{recursive:true})}
})
it('allows an injected clock value but rejects reading the performance clock',()=>{
 const root=mkdtempSync(tmpdir()+'/idle-')
 try{
  mkdirSync(root+'/modules/example',{recursive:true})
  const path=root+'/modules/example/index.ts'
  writeFileSync(path,'export const elapsed=(now:number,start:number)=>now-start')
  check(root)
  for(const code of ['performance.now()', 'globalThis.performance.now()', 'performance["now"]()']){
   writeFileSync(path,'export const now=()=>'+code)
   expect(()=>check(root)).toThrow(/global/)
  }
 }finally{rmSync(root,{recursive:true,force:true})}
})
