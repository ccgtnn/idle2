// Profile-level TD mastery contract, shared with archive validation.
export type Mastery={best:number[],ranks:number[]}
export const points=(p:Mastery)=>Math.floor(p.best[0]/2)+Math.floor(p.best[1]/10)
export const spare=(p:Mastery)=>points(p)-p.ranks.reduce((x,y)=>x+y,0)
export const available=(p:Mastery,i:number)=>i%3===0||p.ranks[i-1]>=2
export function readMastery(raw?:Partial<Mastery>|null):Mastery{
 const p={best:[0,0],ranks:Array<number>(9).fill(0)}
 if(!Array.isArray(raw?.best)||raw.best.length!==2||!raw.best.every(n=>Number.isInteger(n)&&n>=0&&n<=30))return p
 p.best=raw.best.slice()
 if(Array.isArray(raw.ranks)&&raw.ranks.length===9){
  const q={best:p.best,ranks:raw.ranks.slice()}
  if(q.ranks.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=3&&(!n||available(q,i)))&&spare(q)>=0)return q
 }
 return p
}
export function validateMastery(raw:Mastery){
 const p=readMastery(raw)
 if(!Array.isArray(raw?.best)||!Array.isArray(raw?.ranks)||raw.best.length!==2||raw.ranks.length!==9||p.best.some((n,i)=>n!==raw.best[i])||p.ranks.some((n,i)=>n!==raw.ranks[i]))throw Error('Повреждено древо мастерства')
 return p
}
export function learn(p:Mastery,i:number){
 if(!available(p,i)||spare(p)<=0||!(p.ranks[i]<3))return false
 p.ranks[i]++
 return true
}
