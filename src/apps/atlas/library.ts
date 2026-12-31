import {celestia} from './novel'
import {ruta} from './ruta'
import {mokka} from './mokka'
import {brida} from './brida'
import type {StoryBook} from './book'
import type {Hero} from '../../core/cast'

export const books:{hero:Hero,story:StoryBook}[]=[
 {hero:'ssr04',story:ruta},{hero:'cel',story:celestia},
 {hero:'ssr34',story:mokka},{hero:'ssr08',story:brida}
]

export function jump(book:StoryBook,current:readonly number[],index:number){
 if(!book.scenes[index])throw Error('Нет такой главы')
 const picks=[...current]
 for(;;){
  const {chapters}=book.readNovel(picks)
  if(chapters[index])return {picks,offset:chapters[index].start}
  const part=chapters.at(-1)!.parts.at(-1)!
  const choice=part.dialogue.branches.findIndex(b=>!b.gate||b.gate.open)
  if(choice<0)throw Error('Нет доступного ответа')
  picks.push(choice)
 }
}

export function choose(current:readonly number[],at:number,answer:number){
 return current[at]===answer?[...current]:[...current.slice(0,at),answer]
}
