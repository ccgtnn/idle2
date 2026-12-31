import {sourceNames} from '../catalog'
import {pairText} from '../pairs'
import {bloom} from '../evolution'
import {species} from '../rare'
import {arts} from '../wings/catalog'

export function attractors(wing:number){
 if(wing===0)return ['Любое растение']
 const rare=species(wing)
 const skill=arts.find(a=>a.wing===wing)
 const sources=rare?['Редкий зов · '+bloom(rare.flower)!.name]:[sourceNames(wing),'Соседи · '+pairText(wing)]
 const flower=bloom(wing)
 if(flower)sources.push(flower.name)
 if(skill)sources.push('Крылья · '+skill.name)
 return sources
}
