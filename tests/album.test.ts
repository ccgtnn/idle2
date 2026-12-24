import {expect,test} from 'vitest'
import {album,factions,portrait} from '../src/apps/progress/album'
import {pool} from '../src/core/cast'

test('SSR catalog numbers, factions and playable portraits',()=>{
 expect(album.map(c=>c.number)).toEqual(Array.from({length:50},(_,i)=>i+1))
 expect(new Set(album.map(c=>c.name)).size).toBe(50)
 for(const faction of factions)expect(album.filter(c=>c.faction===faction)).toHaveLength(10)
 expect(album.slice(0,30).every(c=>c.src)).toBe(true)
 expect(new Set(album.filter(c=>c.src).map(c=>c.src)).size).toBe(album.filter(c=>c.src).length)
 for(const c of album)if(c.id){
  expect(pool[c.id].name).toBe(c.name)
  expect(pool[c.id].rank).toBe('SSR')
 }
 expect(portrait('cel')).toBeTruthy()
 expect(portrait('tiger')).toBeTruthy()
 expect(portrait('cat')).toBeUndefined()
})
