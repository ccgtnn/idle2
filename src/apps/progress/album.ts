export {album,catalog,portrait,factions,ranks} from '../../core/gallery'

import {album} from '../../core/gallery'
import type {Hero} from '../../core/cast'
const photos=import.meta.glob<string>('../../../art/photos/*/*/*.webp',{query:'?inline',eager:true,import:'default'})
const byId=new Map(album.map(card=>[card.id,photos['../../../art/photos/'+card.photoPath]]))
export const photo=(id:Hero)=>byId.get(id)
