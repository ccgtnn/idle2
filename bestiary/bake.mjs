// Run from repo root with ImageMagick after changing the rig or atlas art.
import {execFileSync} from 'node:child_process'
import {poses,pad,steps} from './motion.js'
const cast=[0,1,2,3,4,5,30],cell=144,cols=steps+4,n=416+pad*2
const sheet=Buffer.alloc(cell*cell*cols*cast.length*4)
function convert(input,...args){
 return execFileSync('convert',args,{input,maxBuffer:20e6})
}
for(const [row,id] of cast.entries()){
 const raw=convert(undefined,'bestiary/atlas'+(1+Math.floor(id/8))+'.webp','-crop',
  '416x416+'+id%4*416+'+'+Math.floor(id%8/4)*416,'+repage','-bordercolor','none','-border',String(pad),'-depth','8','rgba:-')
 let col=0
 for(const [pixels,curl] of poses(raw,id)){
  const phase=col*2*Math.PI/steps
  const dy=curl?0:-Math.round(5*Math.sin(phase)**2)
  const frame=convert(Buffer.from(pixels.buffer),'-size',n+'x'+n,'-depth','8','rgba:-','-background','none',
   '-rotate',String(curl?0:1.2*Math.sin(phase)),'-gravity','center','-extent',n+'x'+n+'+0+'+(-dy),'-resize',cell+'x'+cell,'rgba:-')
  for(let y=0;y<cell;y++)frame.copy(sheet,((row*cell+y)*cols+col)*cell*4,y*cell*4,(y+1)*cell*4)
  col++
 }
}
convert(sheet,'-size',cols*cell+'x'+cast.length*cell,'-depth','8','rgba:-','-quality','85','src/apps/game/defense/swarm.webp')
