import {describe,it,expect} from 'vitest'
import {initial,encodeSave,saveKey,saveVersion} from '../src/modules/farm'
import {snapshotSlot} from '../src/core/browser-snapshot'
import {saveSession} from '../src/modules/farm/session-save'
const prefs={muted:true,wheat:false,paused:true}
function storage(){
 const data=new Map<string,string>(),writes:string[]=[]
 return {data,writes,getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{writes.push(key);data.set(key,value)}}
}
describe('farm persistence controller',()=>{
 it('saves only a changed valid snapshot and preserves the previous good copy',()=>{
  const io=storage(),session=saveSession(snapshotSlot(io,saveKey)),farm=initial()
  expect(session.persist(farm,prefs).status).toBe('saved')
  const first=io.writes.length
  expect(session.persist(farm,prefs).status).toBe('saved')
  expect(io.writes.length).toBe(first)
  farm.money=80
  expect(session.persist(farm,prefs).backupReady).toBe(true)
  expect(session.load(session.backup())?.farm.money).toBe(60)
  expect(session.load('broken')).toBeNull()
  expect(session.view().problem).toContain('Некорректный')
  farm.money=-5
  expect(session.persist(farm,prefs).problem).toContain('Предыдущая')
  expect(session.load(io.getItem(saveKey))?.farm.money).toBe(80)
 })
 it('leaves future snapshots protected during imports and handles a conflicting tab',()=>{
  const io=storage(),text=JSON.stringify({...JSON.parse(encodeSave(initial(),prefs)),version:saveVersion+1})
  io.data.set(saveKey,text)
  const future=saveSession(snapshotSlot(io,saveKey))
  expect(future.badSave).toBe('future')
  expect(future.persist(initial(),prefs,true).status).toBe('protected')
  expect(io.getItem(saveKey)).toBe(text)
  const normal=storage(),a=saveSession(snapshotSlot(normal,saveKey)),b=saveSession(snapshotSlot(normal,saveKey))
  expect(a.persist(initial(),prefs).status).toBe('saved')
  const fresh=initial();fresh.money=100
  expect(b.persist(fresh,prefs).status).toBe('conflict')
  expect(b.view().problem).toContain('Другая вкладка')
 })
 it('requires explicit recovery of a damaged primary and retains the backup',()=>{
  const io=storage(),old=encodeSave(initial(),prefs)
  io.data.set(saveKey,'damaged');io.data.set(saveKey+'.backup',old)
  const session=saveSession(snapshotSlot(io,saveKey))
  expect(session.persist(initial(),prefs).status).toBe('protected')
  const restored=session.load(session.backup())!
  expect(session.persist(restored.farm,restored.prefs,true).status).toBe('saved')
  expect(io.getItem(saveKey+'.backup')).toBe(old)
 })
})
