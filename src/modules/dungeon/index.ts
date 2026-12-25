export type Power = 'row'|'column'|'blast'|'cross'|'nova'
export type Gem = { id:number, kind:number, power?:Power }
export type Board = { n:number, seed:number, serial:number, cells:Gem[], kinds:number[], rocks:number[] }
export type Wave = { before:Gem[], removed:number[], after:Gem[], fired:number[], origins:number[],rocks:number[] }
const row=(i:number,n:number)=>Math.floor(i/n)
const adjacent=(a:number,b:number,n:number)=>[a,b].every(i=>Number.isInteger(i)&&i>=0&&i<n*n)
 && Math.abs(a%n-b%n)+Math.abs(row(a,n)-row(b,n))===1
function draw(s:Board):Gem {
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
 return {id:++s.serial,kind:s.kinds[Math.floor(s.seed/4294967296*s.kinds.length)]}
}
function runs(c:Gem[],n:number){
 const list:number[][]=[]
 for(const step of [1,n])for(let i=0;i<n;i++){
  let line:number[]=[]
  for(let j=0;j<n;j++){
   const k=step===1?i*n+j:j*n+i
   if(line.length&&c[k].kind!==c[line[0]].kind)line=[]
   line.push(k)
   if(line.length===3)list.push(line)
  }
 }
 return list
}
function swap(c:Gem[],a:number,b:number){
 const copy=c.slice()
 copy[a]=c[b];copy[b]=c[a]
 return copy
}
function combo(c:Gem[],a:number,b:number){
 return c[a].power==='nova'||c[b].power==='nova'||!!(c[a].power&&c[b].power)
}
export function hint({n,cells:c,rocks}:Board){
 for(let a=0;a<c.length;a++)for(const b of [a+1,a+n])
  if(!rocks.includes(a)&&!rocks.includes(b)&&adjacent(a,b,n)&&(combo(c,a,b)||runs(swap(c,a,b),n).length))return [a,b]
}
export function playable(s:Board){
 return !runs(s.cells,s.n).length&&!!hint(s)
}
function reshuffle(s:Board){
 const original=s.cells
 for(let attempt=0;attempt<64;attempt++){
  for(let i=s.cells.length-1;i>0;i--){
   s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
   const j=Math.floor(s.seed/4294967296*(i+1))
   const tmp=s.cells[i];s.cells[i]=s.cells[j];s.cells[j]=tmp
  }
  if(playable(s))return
 }
 // A skewed distribution may resist shuffling. Keep every special on refill.
 fill(s)
 original.forEach((g,i)=>{if(g.power)s.cells[i].power=g.power})
}
function fill(s:Board){
 do{
  const c:Gem[]=[], n=s.n; s.cells=c
  for(let i=0;i<n*n;i++){
   let g=draw(s)
   while((i%n>=2&&c[i-1].kind===g.kind&&c[i-2].kind===g.kind)||
    (i>=2*n&&c[i-n].kind===g.kind&&c[i-2*n].kind===g.kind))g=draw(s)
   c.push(g)
  }
 }while(!hint(s))
}
export function board(n=7,seed=42,demo=false,kinds=[0,1,2,3,4,5],rocks:number[]=[]):Board{
 if(![5,6,7,8].includes(n))throw RangeError('size')
 if(new Set(kinds).size<4||kinds.some(k=>!Number.isInteger(k)||k<0||k>5)||rocks.length>4)throw RangeError('layout')
 const s:Board={n,seed,serial:0,cells:[],kinds,rocks}
 fill(s)
 if(demo){
  const k=Math.floor(n/2)*(n+1)
  for(const [offset,power] of [[-1,'row'],[0,'nova'],[1,'blast'],[-n,'column'],[n,'cross']] as const)
   s.cells[k+offset].power=power
 }
 return s
}
function rewards(lines:number[][],preferred:number[],n:number){
 const gifts=new Map<number,Power>()
 const used=new Set<number[]>()
 for(const l of lines)for(const r of lines){
  if(l===r||used.has(l)||used.has(r))continue
  const k=l.find(i=>r.includes(i))
  if(k===undefined)continue
  const end=(a:number[])=>a.at(-1)===k||a[0]===k
  gifts.set(k,Math.max(l.length,r.length)>=5?'nova':end(l)&&end(r)?'blast':'cross')
  used.add(l);used.add(r)
 }
 for(const l of lines)if(!used.has(l)&&l.length>=4){
  const k=preferred.find(i=>l.includes(i))??l[Math.floor(l.length/2)]
  gifts.set(k,l.length>=5?'nova':l[1]-l[0]===1?'row':'column')
 }
 return gifts
}
export function play(input:Board,a:number,b:number){
 const n=input.n
 if(!adjacent(a,b,n)||input.rocks.includes(a)||input.rocks.includes(b))return
 const s={...input,cells:swap(input.cells,a,b)}
 const waves:Wave[]=[]
 for(;;){
  const before=s.cells, lines=runs(before,n)
  const pair=!waves.length&&combo(before,a,b)
  if(!pair&&!lines.length)break
  if(waves.length>=128)throw RangeError("cascade")
  const hits=new Set(lines.flat()),fired:number[]=[]
  const gifts=rewards(lines,waves.length?[]:[b,a],n)
  if(pair){
   hits.add(a);hits.add(b)
   const both=before[a].power==='nova'&&before[b].power==='nova'
   if(both)before.forEach((_,i)=>hits.add(i))
   else if(before[a].power&&before[b].power)
    before.forEach((_,i)=>{if(Math.abs(i%n-b%n)<=1&&Math.abs(row(i,n)-row(b,n))<=1)hits.add(i)})
  }
  // Set iteration visits newly triggered neighbours exactly once.
  for(const k of hits){
   const p=before[k].power
   if(!p)continue
   fired.push(k)
   const color=pair&&(k===a||k===b)?before[k===a?b:a].kind:before[k].kind
   before.forEach((g,i)=>{
    const x=Math.abs(k%n-i%n),y=Math.abs(row(k,n)-row(i,n))
    if((p==='nova'&&g.kind===color)||(p==='blast'&&x<=1&&y<=1)||
       (p==='cross'&&(!x||!y))||(p==='row'&&!y)||(p==='column'&&!x))hits.add(i)
   })
  }
  const after:Gem[]=[],origins:number[]=[]
  for(let x=0;x<n;x++){
   let dest=x+n*(n-1)
   for(let k=dest;k>=0;k-=n){
    const power=gifts.get(k)
    if(power)after[dest]={...before[k],power,id:++s.serial}
    else if(!hits.has(k))after[dest]=before[k]
    else continue
    origins[dest]=k; dest-=n
   }
   const drop=Math.floor(dest/n)+1
   for(;dest>=0;dest-=n){after[dest]=draw(s);origins[dest]=dest-drop*n}
  }
  s.rocks=s.rocks.filter(k=>!hits.has(k)&&![k-1,k+1,k-n,k+n].some(i=>adjacent(k,i,n)&&hits.has(i)))
  waves.push({before,after,removed:[...hits],fired,origins,rocks:s.rocks})
  s.cells=after
 }
 if(!waves.length)return
 const reshuffled=!hint(s)
 if(reshuffled){s.cells=s.cells.slice();reshuffle(s)}
 return {state:s,waves,reshuffled}
}
