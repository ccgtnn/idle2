import {baseBreedIcon} from './breed-catalog'
// One atlas catalogue for CSS icons and the Canvas scene. Index layout is unchanged.
export const iconSheets=[
 {start:93,cols:3,rows:3,name:'craftGood'},
 {start:90,cols:3,rows:1,name:'rareGood'},
 {start:73,cols:4,rows:4,name:'gestures'},
 {start:65,cols:4,rows:2,name:'forestArt'},
 {start:61,cols:2,rows:2,name:'workArt'},
 {start:45,cols:4,rows:4,name:'petArt'},
 {start:41,cols:2,rows:2,name:'cages'},
 {start:25,cols:4,rows:4,name:'herd'},
 {start:16,cols:3,rows:3,name:'extra'},
 {start:0,cols:4,rows:4,name:''}
] as const
const honeyBase:Readonly<Record<number,number>>={104:19,105:19,106:19,107:10,108:99,109:101}
function locateCell(n:number){
 n=baseBreedIcon(n)
 // Honey jars use lightweight CSS in the UI; baked variants reuse their familiar silhouettes.
 if(n>=104)n=honeyBase[n]??n
 const sheet=iconSheets.find(a=>n>=a.start)??iconSheets[iconSheets.length-1]
 const cell=Math.max(0,n-sheet.start)
 return {...sheet,x:cell%sheet.cols,y:Math.floor(cell/sheet.cols)}
}
// All sprite coordinates are immutable and shared by the canvas and DOM renderers.
const cells=Array.from({length:110},(_,n)=>Object.freeze(locateCell(n)))
export function iconCell(n:number){return cells[n]??locateCell(n)}
export function iconPosition(n:number){
 const {x,y,cols,rows}=iconCell(n)
 return x*100/(cols-1)+'% '+(rows===1?0:y*100/(rows-1))+'%'
}
