export type River='lost'|'betrayed'|'saved'|'unseen'
export type Context={
 answers:number[]
 river:River
 dance?:'confided'|'silent'
 knock?:'promise'|'scent'
 storm?:'held'|'beside'
}
type Text=string|((s:Context)=>string)
export type Gate={label:string;open:boolean}
type Option=[Text,Text,Gate?]
export type Step={prompt:Text,choices:Option[]}
export const turn=(prompt:Text,...choices:Option[]):Step=>({prompt,choices})
export const resolve=(text:Text,s:Context)=>typeof text==='string'?text:text(s)
