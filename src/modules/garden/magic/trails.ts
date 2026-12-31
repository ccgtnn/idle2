// Width, start, trap, then blocked cells. Each layout has exactly one solution.
const maps=[
 [[4,6,14,0,1,15],[5,21,5,0,10,13,14,15,20],[5,13,19,0,7,12,14]],
 [[4,2,7,3,9,15],[5,22,2,0,1,5,6,7,12],[5,14,0,1,2,12,13]],
 [[4,1,14,10,12,13],[5,24,16,0,5,13,14,20,21],[5,0,8,7,13,14,20]],
 [[4,9,3,0,12,13],[5,4,18,0,1,2,17,19,24],[5,12,2,3,4,11,22]]
]
export function trail(k:number,wins:number){
 const [size,...cells]=maps[k][wins%3]
 const turns=Math.floor(wins/3)%8
 const [start,end,...stones]=cells.map(i=>{
  let x=i%size,y=Math.floor(i/size)
  if(turns>=4)x=size-1-x
  for(let t=0;t<turns%4;t++)[x,y]=[size-1-y,x]
  return y*size+x
 })
 return {size,start,end,stones,length:size*size-stones.length}
}
export type Trail=ReturnType<typeof trail>
export function nextSteps(t:Trail,path:number[]){
 const i=path.at(-1)??t.start,n=t.size
 if(i===t.end)return []
 return [i-1,i+1,i-n,i+n].filter(j=>j>=0&&j<n*n&&Math.abs(i%n-j%n)<=1&&
  j!==t.start&&!path.includes(j)&&!t.stones.includes(j)&&(j!==t.end||path.length===t.length-2))
}
export function legal(t:Trail,path:number[]){
 return Array.isArray(path)&&path.length<t.length&&path.every((j,i)=>nextSteps(t,path.slice(0,i)).includes(j))
}
// Only run on a hint request, never during the clock tick.
export function hint(t:Trail,path:number[]):number|undefined{
 for(const j of nextSteps(t,path)){
  if(j===t.end||hint(t,[...path,j])!==undefined)return j
 }
}
