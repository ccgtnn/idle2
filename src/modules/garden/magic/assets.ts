import {skyWing} from './sky/catalog'
import {legend} from './legends'
import {species} from './rare'
import type {Plant} from './model'
const assets=import.meta.glob(['../../../../art/garden/magic/*.webp','!../../../../art/garden/magic/crowns.webp'],{eager:true,query:'?url',import:'default'}) as Record<string,string>
export const art=(type:'boss'|'plant'|'wing'|'bottle'|'guardian'|'bloom'|'rare'|'mutation',id:number)=>assets['../../../../art/garden/magic/'+type+id+'.webp']
export const plantArt=(p:Plant)=>p.mutation?art('mutation',p.mutation):p.bloom?art('bloom',p.bloom):art('plant',p.id)
export const wingArt=(id:number)=>art(species(id)||legend(id)||skyWing(id)?'rare':'wing',id)
