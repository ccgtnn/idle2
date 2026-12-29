// Shared atlas addresses and artwork anchors for field Canvas and DOM previews.
import {buildings,type Site} from './catalog'

const cells={well:0,store:1,cart:2,oven:3,dairy:4,mill:5}
export const facadeAnchors={
 mill:[[57.7,46],[50,47.7],[49.3,40]],
 well:[[47,68],[53,65],[49,65]],
 oven:[[29,16,44,62],[32,8,43,59],[29,9,40,68]],
 dairy:[[48,69],[39,73],[45,73]]
}
export function tierCell(site:Site,tier:number){
 const n=cells[site]+6*(tier-1)
 return {cols:3,rows:4,x:n%3,y:Math.floor(n/3)}
}
export function tierPosition(site:Site,tier:number){
 const {x,y}=tierCell(site,tier)
 return x*50+'% '+y*100/3+'%'
}
export type AnchorSite=keyof typeof facadeAnchors
export function facadeAnchor(site:AnchorSite,tier:number,offset=0){
 const a=facadeAnchors[site][tier]
 return {x:a[offset]/100,y:a[offset+1]/100}
}
export function siteWidth(site:Site){return site==='store'?34:site==='cart'||site==='well'?29:site==='oven'?24:23}
export function facadeBox(site:Site,tier:number,w:number,h:number){
 const width=siteWidth(site)*w/100
 const wide=site==='well'||site==='store'||site==='cart'
 const height=wide?h*.13:site==='oven'?h*.19:width
 const cx=buildings[site][2]*w/100,cy=buildings[site][3]*h/100
 const base=site==='store'?Math.min(width*1.05,h*.16):wide?Math.min(width,h*.141):width*(site==='oven'?1.06:site==='dairy'?1.02:1)
 const size=base*(tier===0?.94:tier===2?1.04:1)
 const bottom=site==='mill'?0:site==='store'?.03:wide||site==='oven'?.05:.04
 const x=cx+width*(site==='oven'?.02:site==='dairy'?.01:0)
 const y=cy+height*(.5-bottom)-size/2
 return {x,y,size,cx,cy,width,height}
}
