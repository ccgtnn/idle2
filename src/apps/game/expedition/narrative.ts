import type {Hero} from '../../../core/cast'

export type Passage = {title:string, text:string, speaker?:Hero, line?:string}
export type Leg = [Passage,Passage,Passage,Passage]
