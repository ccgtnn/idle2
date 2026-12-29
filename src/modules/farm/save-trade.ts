import {goods,products,slots,value,type Basket} from './catalog'
import {stat} from './inventory'
import {hasBranch} from './progression'
import {orders} from './orders'
import {contractById,contractRemaining} from './guild'
import {validateSpecial} from './save-special'
import {obj,int,bool,one,exact,arr,sameBasket,type SaveRoot} from './save-checks'
import type {Farm} from './farm-state'

// Levels, stock, cargo and paths have been checked by validateEconomy.
export function validateTrade(v:SaveRoot,version:number,basket:(value:unknown)=>value is Basket){
 const s=v as unknown as Farm
 const {levels,cargo}=s
 if(!obj(v.route)||!one(v.route.kind,['off','repeat','orders']))return false
 if(v.route.kind==='repeat'&&(!exact(v.route,['kind','cargo'])||!basket(v.route.cargo)||!slots(v.route.cargo)))return false
 if(v.route.kind!=='repeat'&&!exact(v.route,['kind']))return false
 if(v.route.kind!=='off'&&levels.cart<1||v.route.kind==='orders'&&levels.cart<2)return false
 if(!arr(v.completed,6)||v.completed.length<3||!v.completed.every(n=>int(n)))return false
 if(!obj(v.guild)||!exact(v.guild,['active','serial','receipts','auto'])||!int(v.guild.serial)||!bool(v.guild.auto)||!arr(v.guild.receipts,30000))return false
 const g=v.guild
 let lastSerial=0
 for(const r of g.receipts as unknown[]){
  if(!obj(r)||!exact(r,['serial','id','bonus','reputation'])||!int(r.serial,lastSerial+1,g.serial as number)||typeof r.id!=='string'||!int(r.bonus,1,100000))return false
  const c=contractById(r.id);if(!c||r.reputation!==c.reputation)return false
  lastSerial=r.serial
 }
 if(g.active!==null){
  const a=g.active
  if(!obj(a)||!exact(a,['serial','id','bonus','delivered','shipping'])||!int(a.serial,lastSerial+1,g.serial as number)||a.serial!==g.serial||typeof a.id!=='string'||!int(a.bonus,1,100000)||!basket(a.delivered)||!bool(a.shipping))return false
  const c=contractById(a.id)
  if(!c||goods.some(k=>(a.delivered as Basket)[k]!>(c.cost[k]??0))||sameBasket(a.delivered,c.cost))return false
  if(a.shipping&&(!Number(v.trip)||v.delivery!==null||goods.some(k=>(cargo[k]??0)>(c.cost[k]??0)-((a.delivered as Basket)[k]??0))))return false
 }else if(g.auto)return false
 if(g.auto&&levels.cart<6)return false
 if(s.route.kind==='repeat'&&slots(s.route.cargo)>stat(s,'cart'))return false
 if(s.trip===0&&(s.payment!==0||slots(cargo)!==0||s.delivery!==null||s.guild.active?.shipping))return false
 if(s.trip>0&&(!slots(cargo)||slots(cargo)>stat(s,'cart')||s.payment<value(cargo)))return false
 if(s.delivery!==null){
  const board=orders(s.completed,s.levels.cart)
  if(!int(s.delivery,0,board.length-1)||!sameBasket(cargo,board[s.delivery].cost)||!s.trip)return false
 }
 if(!validateSpecial(v,version))return false
 if(s.special?.shipping)return true
 if(!s.trip)return true
 // A fair may end and the cart may level up in transit. Accept only a possible
 // departure quote, including a pre-upgrade quote. Never reprice the live trip.
 const order=s.delivery===null?undefined:orders(s.completed,s.levels.cart)[s.delivery]
 const contract=s.guild.active?.shipping&&sameBasket(cargo,contractRemaining(s))?s.guild.active.bonus:0
 const base=value(cargo),fair=base+(cargo.egg??0)*products.egg[1]
 const bonus=order?.bonus??contract
 for(const price of [base,fair]){
  if(s.payment===price+bonus)return true
  if(hasBranch(s,'cart','vii','a')&&s.payment===Math.floor(price*11/10)+bonus)return true
  if(order&&hasBranch(s,'cart','vii','b')&&s.payment===price+Math.floor(bonus*3/2))return true
 }
 return false
}
