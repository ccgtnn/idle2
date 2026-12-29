import {goods,recipes,workshops,type Basket} from './catalog'

export type R=Record<string,unknown>
export const obj=(v:unknown):v is R=>typeof v==='object'&&v!==null&&!Array.isArray(v)
export const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max
export const num=(v:unknown,min=0,max=100):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
export const bool=(v:unknown):v is boolean=>typeof v==='boolean'
export const one=(v:unknown,choices:readonly unknown[])=>choices.includes(v)
export const keys=(v:R,allowed:readonly string[])=>Object.keys(v).every(k=>allowed.includes(k))
export const exact=(v:R,allowed:readonly string[])=>keys(v,allowed)&&allowed.every(k=>Object.hasOwn(v,k))
export const arr=(v:unknown,max:number):v is unknown[]=>Array.isArray(v)&&v.length<=max
export const allInt=(v:R,names:readonly string[],min=0,max=Number.MAX_SAFE_INTEGER)=>names.every(k=>int(v[k],min,max))
export const basket=(v:unknown):v is Basket=>obj(v)&&keys(v,goods)&&Object.values(v).every(n=>int(n,0,1_000_000_000))
export const point=(v:unknown):v is R&{x:number,y:number}=>obj(v)&&num(v.x)&&num(v.y)
export const sameBasket=(a:Basket,b:Basket)=>goods.every(k=>(a[k]??0)===(b[k]??0))
export const seed=(v:unknown)=>int(v,1,2147483646)
export const chosen=(v:unknown)=>v==='a'||v==='b'
export const stationKeys=workshops.flatMap(k=>[k,k+'2',k+'3'])
export const recipeFor=(v:unknown,site:string,level:number,apiary=0)=>typeof v==='string'&&Object.hasOwn(recipes,v)&&recipes[v].site===site&&(recipes[v].unlock??0)<=level&&(recipes[v].apiary??0)<=apiary
export const tickMax=1_000_000_000

export type SaveRoot=R&{tick:number,id:number,serial:number}
