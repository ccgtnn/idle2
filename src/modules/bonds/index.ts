import {choices,type Memory,type Move} from './memory'
import {listener,type Line} from './personality'
import {progress,type Stage} from './progress'
import {scene} from './dialogue'
export type Story={line:Line,base:Stage,memory:Memory}
export const start=(line:Line,base:Stage='Влюблённость'):Story=>({line,base,memory:[]})
export function read({line,base,memory}:Story){
 const state=progress(listener(line),base,memory)
 return {...state,...scene(line,base,memory),choices:choices(memory,state.canConfess)}
}
export function act(s:Story,move:Move):Story{
 if(!read(s).choices.includes(move))throw Error('Этот выбор уже недоступен')
 return {...s,memory:[...s.memory,move]}
}
export const cases={'С начала':[],'Без обещания':['free','arrive'],'Сдержано':['promise','arrive'],'Нарушено':['promise','miss']} as const
export function scenario(line:Line,base:Stage,key:keyof typeof cases){
 let s=start(line,base)
 for(const move of cases[key])s=act(s,move)
 return s
}
