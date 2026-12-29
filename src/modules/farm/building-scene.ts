// Visual-only building layer. Reuses the field loop, atlases and authoritative jobs.
import {buildings,sites,type Site} from './catalog'
import {visualTier} from './progression'
import {nextJob} from './production'
import {activity,cartPosition} from './motion'
import {facadeBox,facadeAnchor,tierCell,type AnchorSite} from './facade-art'
import {atlasCell,ellipse,sprite,type Atlases} from './canvas-sprites'
import {actorMotion} from './actor-motion'
import type {Farm} from './farm-state'

type Box=ReturnType<typeof facadeBox>
function anchor(box:Box,site:AnchorSite,tier:number,offset=0){
 const a=facadeAnchor(site,tier,offset)
 return {x:box.x+(a.x-.5)*box.size,y:box.y+(a.y-.5)*box.size}
}
function shadow(ctx:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number){
 // A compact contact shadow on the existing terrain, no baked ground tile.
 ellipse(ctx,x,y,rx,ry,'#292b191c')
 ellipse(ctx,x,y,rx*.68,ry*.64,'#292b1928')
}
function puffs(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,ms:number,water:boolean){
 const period=water?1150:1800,r=w*.007
 for(let i=0;i<3;i++){
  const t=((ms%period-i*430+period)%period)/period
  ctx.globalAlpha=Math.min(1,t/.2,(1-t)/.65)
  const size=r*(water?.5+.5*Math.sin(t*Math.PI):.45+1.35*t)
  ellipse(ctx,x+w*(water?.021:.0294)*t,y-w*(water?.0364:.0644)*t,size,size,water?'#80eaff':'#fffce0')
 }
 ctx.globalAlpha=1
}
function details(ctx:CanvasRenderingContext2D,atlas:Atlases,site:Site,tier:number,box:Box,w:number,ms:number,s:Farm,still:boolean){
 const busy=activity(s,site)>0
 if(site==='mill'){
  const a=anchor(box,site,tier),size=box.size*(tier===0?.79:.89)
  const speed=(nextJob(s,'mill')?.duration??100)<40?1200:2300
  ctx.save();ctx.translate(a.x,a.y)
  if(busy&&!still)ctx.rotate(ms/speed*Math.PI*2)
  sprite(ctx,atlas,62,0,-size*.02,size);ctx.restore()
 }
 if(!busy||still)return
 if(site==='oven'){
  const a=anchor(box,site,tier,2),r=box.size*.14
  ctx.globalAlpha=.55+.3*Math.sin(ms/120)
  ellipse(ctx,a.x,a.y,r*.82,r*.82,'#ff821633')
  ellipse(ctx,a.x,a.y,r*.48,r*.48,'#fff78499')
  ctx.globalAlpha=1
 }
 if(site==='oven'||site==='well'||site==='dairy'){
  const a=anchor(box,site,tier)
  puffs(ctx,a.x,a.y,w,ms,site==='well')
 }
}
export function buildingScene(atlas:Atlases){
 const motion=actorMotion()
 return {
  draw(ctx:CanvasRenderingContext2D,w:number,h:number,ms:number,s:Farm,still:boolean){
   motion.begin()
   for(const site of sites){
    const tier=visualTier(s.levels[site]),box=facadeBox(site,tier,w,h)
    let bump=0,angle=0
    if(site==='cart'&&s.trip){
     shadow(ctx,box.cx,box.cy+box.height*.325,box.width*.32,box.height*.085)
     const offset=cartPosition(s.trip,s.tripTotal)*box.width/w
     box.x+=motion.position('cart',offset,0,s.tick,ms,still).x*w/100
     if(box.x-box.size/2>w)continue
     if(!still){bump=(1-Math.cos(ms*Math.PI/190))*box.size*.01;angle=bump/box.size*.87}
    }
    shadow(ctx,box.x,box.y+box.size*.425,box.size*.35,box.size*.065)
    const moving=!!(bump||angle)
    if(moving){ctx.save();ctx.translate(box.x,box.y-bump);ctx.rotate(angle)}
    const x=moving?0:box.x,y=moving?0:box.y
    if(tier)atlasCell(ctx,atlas.tierArt,tierCell(site,tier),x,y,box.size)
    else sprite(ctx,atlas,buildings[site][1],x,y,box.size)
    if(moving)ctx.restore()
    details(ctx,atlas,site,tier,box,w,ms,s,still)
   }
   motion.end()
  },
  reset(){motion.reset()}
 }
}
