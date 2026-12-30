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
 const {picks,chapters}=book.readNovel(current,index)
 return {picks,offset:chapters[index].start}
}

export function choose(current:readonly number[],at:number,answer:number){
 return current[at]===answer?[...current]:[...current.slice(0,at),answer]
}
