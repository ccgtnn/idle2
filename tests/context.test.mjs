import {it,expect} from 'vitest'
import {context} from '../scripts/context.mjs'
import {check} from '../scripts/check.mjs'
const edges=check()
it('narrows the context to a unit and names direct consumers and checks',()=>{
 const s=context(edges,'economy/rewards').join('\n')
 for(const term of ['src/modules/economy/rewards.ts','modules/economy/index.ts','tests/economy.test.ts','tests/mobile/economy.mjs','docs/special-economy.md','idle-game/src/meta/economy/rewards.ts'])expect(s).toContain(term)
 expect(s).not.toContain('modules/summon/')
})
it('keeps module discovery and asset-heavy modules compact',()=>{
 expect(context(edges).join(' ')).toContain('pip-boy')
 expect(context(edges,'heroes').join(' ')).not.toContain('base64,')
 expect(()=>context(edges,'heroes/missing')).toThrow(/Нет такого/)
})
it('resolves the Pip-Boy alias and keeps the existing technical path',()=>{
 const info=context(edges,'pip-boy/training')
 expect(info).toEqual(context(edges,'special/training'))
 expect(info.join(' ')).toContain('modules/special/training.ts')
 expect(context(edges,'Pip-Boy').join(' ')).toContain('idle-game/src/meta/feed-rewards.ts')
})
