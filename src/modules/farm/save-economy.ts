import {validateTrade} from './save-trade'
import {honeyLevel} from './save-apiary'
import type {Farm} from './farm-state'
import {sites,workshops,type Site,type Basket,type WorkshopSite,type Item} from './catalog'
import {stat,used} from './inventory'
import {stationLimit,queueLimit} from './production'
import {events as weatherEvents} from './season'
import {obj,int,one,keys,exact,arr,allInt,basket as validBasket,point,seed,chosen,stationKeys,recipeFor,type R,type SaveRoot} from './save-checks'

// Inventory, paid jobs, weather, routes and fixed shipment receipts must agree.
export function validateEconomy(v:SaveRoot,version:number){
 const level=version>=5&&obj(v.apiary)?Number(v.apiary.level):0
 const basket=(b:unknown):b is Basket=>validBasket(b)&&(version>=3||!Object.hasOwn(b,'sapphireEgg')&&!Object.hasOwn(b,'lunarMilk'))&&Object.keys(b).every(k=>honeyLevel(k as Item)<=level)
 if(![v.stock,v.cargo,v.crafted,v.sold,v.gathered].every(basket))return false
 if(!obj(v.levels)||!exact(v.levels,sites)||!sites.every(k=>int((v.levels as R)[k],0,9)))return false
 const levels=v.levels as Record<Site,number>
 if(!obj(v.paths)||!keys(v.paths,sites)||!obj(v.masteries)||!keys(v.masteries,sites))return false
 for(const b of sites){
  const p=v.paths[b]
  if(p!==undefined&&(!obj(p)||!keys(p,['iv','vii'])))return false
  const iv=obj(p)?p.iv:undefined,vii=obj(p)?p.vii:undefined
  if(levels[b]>=3?!chosen(iv):iv!==undefined)return false
  if(levels[b]>=6?!chosen(vii):vii!==undefined)return false
  if(v.masteries[b]!==undefined&&(levels[b]!==9||!chosen(v.masteries[b])))return false
 }
 if(!obj(v.jobs)||!keys(v.jobs,stationKeys)||!obj(v.waiting)||!keys(v.waiting,workshops)||
  !obj(v.last)||!keys(v.last,workshops)||!obj(v.perkBatches)||!exact(v.perkBatches,workshops)||!allInt(v.perkBatches,workshops))return false
 for(const [k,j] of Object.entries(v.jobs)){
  const site=k.replace(/[23]$/,'') as WorkshopSite
  if(!obj(j)||!exact(j,['ticks','duration','output','qty'])||!int(j.duration,1,10000)||!int(j.ticks,1,j.duration)||!int(j.qty,1,4)||!recipeFor(j.output,site,levels[site],level))return false
  if(Number(k.slice(site.length)||1)>stationLimit(v as unknown as Farm,site))return false
 }
 for(const [site,q] of Object.entries(v.waiting)){
  if(!arr(q,queueLimit(v as unknown as Farm,site as Site)))return false
  if(!q.every(b=>obj(b)&&exact(b,['item','qty'])&&int(b.qty,1,4)&&recipeFor(b.item,site,levels[site as Site],level)))return false
 }
 for(const [site,k] of Object.entries(v.last))if(!recipeFor(k,site,levels[site as Site],level))return false
 if(!obj(v.season)||!exact(v.season,['active','until','next','seed','bag','bonus'])||
  !(v.season.active===null||one(v.season.active,Object.keys(weatherEvents)))||
  !allInt(v.season,['until','next'])||!seed(v.season.seed)||!arr(v.season.bag,5)||
  !v.season.bag.every(k=>one(k,Object.keys(weatherEvents)))||new Set(v.season.bag).size!==v.season.bag.length||
  (v.season.active==='gold'?!point(v.season.bonus):v.season.bonus!==null))return false
 if(v.season.active!==null&&Number(v.season.until)<=v.tick)return false
 const s=v as unknown as Farm
 if(sites.some(b=>!Number.isFinite(stat(s,b)))||s.water>stat(s,'well')||s.refill>s.refillTotal||s.trip>s.tripTotal||used(s)>stat(s,'store'))return false
 return validateTrade(v,version,basket)
}
