import {choices,type Memory,type Move} from './memory'
import {listener,type Line} from './personality'
import {progress,type Stage} from './progress'
import {scene,reply} from './dialogue'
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


// The clearing is a story encounter. Only the terrace uses the personal line.
export const greetings={
 curious:{answer:'А ты всегда разговариваешь с наручными компьютерами?',
  response:'Только если они отвечают! Я Селестия. А ты, я вижу, ещё и остряк. Погоди, я подложу тебе листок. На этой застёжке холодно сидеть.'},
 lost:{answer:'Это я. Я даже не помню, как сюда попал.',
  response:'Я Селестия. Знаешь, я храню мелочи, чтобы не забывать важные дни. Вот, возьми этот листок. Пусть у тебя будет память о нашей первой встрече.'}
} as const
export type Greeting=keyof typeof greetings
export type Invitation='promise'|'free'
export type Answer=Greeting|Invitation
export type Encounter={greeting:Greeting,invitation?:Invitation}
export function terrace(meeting:Encounter){
 const story=start('cel','Знакомство')
 return read(meeting.invitation?act(story,meeting.invitation):story)
}
export function words(answer:Answer){
 return answer==='promise'||answer==='free'?reply('cel',answer):greetings[answer].answer
}
export function respond(previous:Encounter|undefined,answer:Answer,owned:boolean):Encounter{
 if(!previous&&(answer==='curious'||answer==='lost'))return {greeting:answer}
 if(previous&&owned&&!previous.invitation&&(answer==='promise'||answer==='free'))
  return {...previous,invitation:answer}
 throw Error('Этот ответ сейчас недоступен')
}
