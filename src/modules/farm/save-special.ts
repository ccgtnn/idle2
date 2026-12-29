import {goods,value,type Basket} from './catalog'
import {specialIds,specialOffer,specialPremium,validSpecial} from './special-orders'
import {obj,keys,exact,int,sameBasket,type SaveRoot} from './save-checks'
import type {Farm} from './farm-state'

// Called after the standard trade shape, inventory, levels and paths are checked.
export function validateSpecial(v:SaveRoot,version:number){
 const state=v.special
 if(state===undefined)return true
 if(version<6||v.campaign||!obj(state)||!exact(state,['pinned','shipping','done'])||
    state.pinned!==null&&!validSpecial(state.pinned)||!obj(state.done)||!keys(state.done,specialIds))return false
 const s=v as unknown as Farm
 let count=0
 const delivered:Basket={}
 for(const id of specialIds){
  const n=state.done[id]
  if(n===undefined)continue
  if(!int(n,1,s.trips))return false
  count+=n
  const {cost}=specialOffer(id)
  for(const k of goods)if(cost[k])delivered[k]=(delivered[k]??0)+cost[k]!*n
 }
 if(count>s.trips||goods.some(k=>(delivered[k]??0)>(s.sold[k]??0)))return false
 const job=state.shipping
 if(job===null)return true
 if(!obj(job)||!exact(job,['id','cartLevel'])||!validSpecial(job.id)||job.id===state.pinned||
    !int(job.cartLevel,0,s.levels.cart)||!s.trip||s.delivery!==null||s.guild.active?.shipping)return false
 const {cost}=specialOffer(job.id)
 if(!sameBasket(s.cargo,cost))return false
 // No egg price varies on these routes. Apply the branch in force at departure only.
 const branch=job.cartLevel>=6?s.paths.cart?.vii:undefined
 const base=value(cost),bonus=specialPremium(s,job.id)
 return s.payment===(branch==='a'?Math.floor(base*11/10):base)+(branch==='b'?Math.floor(bonus*3/2):bonus)
}
