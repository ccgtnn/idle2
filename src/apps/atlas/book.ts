import {episode,type Card} from './atlas'
import type {Gate} from './steps'
import type {sequence} from './forest'
import {resolve,type Step,type River} from './steps'

type Part=Omit<ReturnType<typeof sequence>[number],'dialogue'>&{dialogue:NonNullable<Card['dialogue']>}
type Scene={stage:number;card:Card;line:string}
export type Log={at:(card:Card,n:number)=>number|undefined;record:(c:Card)=>number|undefined;answer:(c:Card)=>number|undefined}
type Chapter={steps?:(Step|((answers:number[])=>Step))[];river?:River;legacy?:(i:number)=>Part;closing?:(answers:number[])=>string}
export type StoryBook=ReturnType<typeof makeBook<Scene>>

export function makeBook<S extends Scene>(meta:{title:string;name:string;intro:string;id:string;decisions:number;revision?:number},
 scenes:S[],render:(scene:S,memory:Log)=>Chapter,finish:(memory:Log)=>string){
 const phases=['Знакомство','Настороженность','Привычка','Приятельство','Дружба','Близкая дружба','Любовь'].map((title,i)=>({
  title,chapters:scenes.flatMap((s,j)=>s.stage===i?[j]:[])
 }))
 const headings=['I','II','III','IV','V','VI','VII']
 function phaseLabel(i:number){
  const n=scenes[i].stage
  return headings[n]+' · '+phases[n].title
 }
 function readNovel(choices:readonly number[],autoUntil=0){
  const picks=[...choices]
  const seen=new Map<Card,number>()
  const log=new Map<Card,number[]>()
  const memory:Log={at:(c,n)=>log.get(c)?.[n],record:c=>log.get(c)?.at(-1),answer:c=>seen.get(c)}
  const chapters:{start:number;parts:Part[];done:boolean}[]=[]
  let pos=0
  for(const scene of scenes){
   const start=pos
   const {card}=scene
   const {steps,legacy,closing,river='unseen'}=render(scene,memory)
   const answers:number[]=[]
   const parts:Part[]=[]
   const ctx={answers,river}
   for(let i=0;;i++){
    let part:Part
    if(steps){
     const source=steps[i]
     const step=typeof source==="function"?source(answers):source
     const final=i===steps.length-1
     const opening=resolve(step.prompt,ctx)
     const branches=step.choices.map(([a,b,gate])=>({answer:resolve(a,ctx),response:resolve(b,ctx),gate}))
     const key=i?episode(card.title+' · '+(i+1),meta.title,'','','','','',''):card
     part={card:key,opening,dialogue:{opening,branches},pick:undefined,final,
      label:final?'Развязка':'Решение '+(i+1),closing:''}
    }else if(legacy)part=legacy(i)
    else throw Error('Нет текста главы '+card.title)
    parts.push(part)
    if(pos===picks.length){
     if(chapters.length>=autoUntil)break
     // Resolve gates against the same memory as an explicit choice.
     const first=part.dialogue.branches.findIndex(b=>b.gate?.open!==false)
     if(first<0)throw Error('Нет доступного ответа')
     picks.push(first)
    }
    const pick=picks[pos++]
    const branch:{answer:string;gate?:Gate}|undefined=part.dialogue.branches[pick]
    if(!Number.isInteger(pick)||!branch||branch.gate?.open===false)throw Error('Недоступный ответ')
    part.pick=pick
    seen.set(part.card,pick)
    answers.push(pick)
    if(part.final){
     if(closing)part.closing=closing(answers)
     break
    }
   }
   log.set(card,answers)
   const done=parts.at(-1)!.pick!==undefined
   chapters.push({start,parts,done})
   if(!done)break
  }
  if(pos!==picks.length)throw Error('Лишние ответы')
  const complete=chapters.length===scenes.length&&chapters.at(-1)!.done
  return {picks,chapters,complete,ending:complete?finish(memory):''}
 }
 return {...meta,scenes,phases,phaseLabel,readNovel}
}
