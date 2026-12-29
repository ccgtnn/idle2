import type {AutomationOwner} from './automation'
import type {SpecialOwner} from './special-orders'
import type {ApiaryOwner} from './apiary-state'
import {type Masteries} from './mastery'
import {guildState} from './guild'
import {type Paths} from './progression'
import {season} from './season'
import {type Basket,type Site,type Item,type WorkshopSite} from './catalog'

export type Batch={item:Item,qty:number}
export type Job={ticks:number,duration:number,output:Item,qty:number}
export type Station=WorkshopSite|`${WorkshopSite}2`|`${WorkshopSite}3`
export type Route={kind:'off'}|{kind:'repeat',cargo:Basket}|{kind:'orders'}
export function economy(){
 return {...guildState(),masteries:{} as Masteries,autoSow:false,season:season(),payment:0,money:60,revenue:0,water:5,refill:0,refillTotal:40,waterings:0,irrigation:false,stock:{} as Basket,
 levels:{well:0,store:0,cart:0,oven:0,mill:0,dairy:0},paths:{} as Paths,
 jobs:{} as Partial<Record<Site|Station,Job>>,
 waiting:{} as Partial<Record<Site,Batch[]>>,last:{} as Partial<Record<Site,Item>>,
 perkBatches:{mill:0,dairy:0,oven:0},ovenAuto:false,millAuto:false,dairyAuto:false,route:{kind:'off'} as Route,routeDelay:0,
 completed:[0,0,0],delivery:null as number|null,
 crafted:{} as Basket,sold:{} as Basket,trips:0,
 trip:0,tripTotal:90,cargo:{} as Basket}
}
export type Economy=ReturnType<typeof economy>&ApiaryOwner&SpecialOwner&AutomationOwner
