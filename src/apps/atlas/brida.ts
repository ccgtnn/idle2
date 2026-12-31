import {episode} from './atlas'
import {makeBook} from './book'
import {resolveVariant} from './brida-format'
import {early} from './brida-early'
import {middle} from './brida-middle'
import {late} from './brida-late'

const chapters=[...early,...middle,...late]
const title='По своей воле'
const scenes=chapters.map(({title:name,meta,steps},index)=>{
 const [,,line,...place]=meta.split(' · ')
 return {index,stage:Math.floor(index/2),line,card:episode(name,title,place.join(' · '),'','','','',''),steps}
})
const endings=chapters.at(-1)!.steps.at(-1)![0].c.map(c=>c.end)
export const brida=makeBook({id:'brida',name:'Брида',title,decisions:60,
 intro:'Она оставила дверцу на самом виду. Я хотел узнать, где она меня ждёт.'},
 scenes,({index,steps},memory)=>({
  steps:steps.map(variants=>(answers:number[])=>resolveVariant(variants,(ch,n)=>{
   const pick=ch===index+1?answers[n-1]:memory.at(scenes[ch-1].card,n-1)
   if(pick===undefined)throw Error('Нет воспоминания Бриды '+ch+'.'+n)
   return pick
  }))
 }),memory=>endings[memory.record(scenes.at(-1)!.card)!])
