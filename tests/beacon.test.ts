import {it,expect} from 'vitest'
import {stages,light} from '../src/modules/beacon'
it('all beacon stages',()=>{for(const s of stages)expect(light(s.level)).toEqual({cost:s.cost,radius:s.radius})})
