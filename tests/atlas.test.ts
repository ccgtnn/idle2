import {expect,test} from 'vitest'
import {books,jump,choose} from '../src/apps/atlas/library'
import {pool} from '../src/core/cast'

for(const {hero,story} of books)test(story.name+' · все главы и финалы',()=>{
 expect(pool[hero].name).toBe(story.name)
 const endings=new Set<string>()
 for(let route=0;route<6;route++){
  const picks:number[]=[]
  for(let i=0;i<story.decisions;i++){
   const state=story.readNovel(picks)
   const part=state.chapters.at(-1)!.parts.at(-1)!
   const branches=part.dialogue.branches
   const available=branches.map((_,i)=>i).filter(j=>branches[j].gate?.open!==false)
   expect(available.length).toBeGreaterThan(0)
   for(const branch of branches){
    expect(branch.answer.trim()).toBeTruthy()
    expect(branch.response).not.toContain('undefined')
   }
   if(i===story.decisions-1){
    for(const j of available)endings.add(story.readNovel([...picks,j]).ending)
   }
   picks.push(available[(route<3?route:route+i)%available.length])
  }
  const result=story.readNovel(picks)
  expect(result.complete).toBe(true)
  expect(result.chapters).toHaveLength(story.scenes.length)
  expect(result.ending).toBeTruthy()
 }
 expect(endings.size).toBe(hero==='cel'?2:3)
 const index=story.scenes.length-1
 const skip=jump(story,[],index)
 expect(story.readNovel(skip.picks).chapters[index].parts).toHaveLength(1)
 expect(jump(story,skip.picks,0).picks).toEqual(skip.picks)
 expect(()=>story.readNovel([99])).toThrow()
},30000)

test('Смена ответа отбрасывает только зависимое продолжение',()=>{
 expect(choose([1,1,0],1,1)).toEqual([1,1,0])
 expect(choose([1,1,0],1,0)).toEqual([1,0])
})

test('Брида · Соня помнит только выбранное прошлое',()=>{
 const book=books[3].story
 const first=jump(book,[],8)
 const versions=new Set()
 for(const trap of [0,1])for(const truth of [0,1]){
  const picks=[...first.picks]
  picks[2]=trap
  picks[10]=truth
  versions.add(book.readNovel(picks).chapters[8].parts[0].opening)
 }
 expect(versions.size).toBe(4)
})

test('Мокка · проверка доверия в 13.3 учитывает выбор 09.1',()=>{
 const book=books[2].story
 const {picks}=jump(book,[],12)
 const at=book.readNovel(picks).chapters[8].start
 const open=[...picks,0,0]
 const locked=[...open]
 locked[at]=1
 const gate=(choices:number[])=>book.readNovel(choices).chapters[12].parts[2].dialogue.branches[2].gate
 expect(gate(open)?.open).toBe(true)
 expect(gate(locked)?.open).toBe(false)
 expect(()=>book.readNovel([...locked,2])).toThrow('Недоступный ответ')
})

for(const {story} of books)test(story.name+' · переход к каждой главе за один проход с сохранением выбора',()=>{
 // Read normally, starting with a manual answer, then taking the first unlocked option.
 const initial=Object.freeze([1])
 const expected=[...initial]
 const calls:number[]=[]
 const tracked={...story,readNovel(...args:Parameters<typeof story.readNovel>){
  calls.push(args[0].length)
  return story.readNovel(...args)
 }}
 for(let i=0;i<story.scenes.length;i++){
  let path=story.readNovel(expected)
  while(!path.chapters[i]){
   const last=path.chapters.at(-1)!.parts.at(-1)!
   expected.push(last.dialogue.branches.findIndex(b=>b.gate?.open!==false))
   path=story.readNovel(expected)
  }
  calls.length=0
  expect(jump(tracked,initial,i)).toEqual({offset:path.chapters[i].start,picks:expected})
  expect(calls).toHaveLength(1)
 }
 expect(jump(story,expected,0)).toEqual({picks:expected,offset:0})
 expect(()=>jump(story,[99],1)).toThrow('Недоступный ответ')
 expect(()=>jump(story,[],story.scenes.length)).toThrow('Нет такой главы')
})
