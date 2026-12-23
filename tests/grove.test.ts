import {it,expect} from 'vitest'
import {stages,harvest} from '../src/modules/grove'
it('all grove stages',()=>{for(const s of stages)expect(harvest(3600000,s.level)/60000).toBe(s.rate)})
