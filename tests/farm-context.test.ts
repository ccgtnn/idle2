import {describe,it,expect} from 'vitest'
import {check} from '../scripts/check.mjs'
import {context} from '../scripts/context.mjs'
import {farmAudit,farmLinks} from '../scripts/farm-context.mjs'

describe('farm maintenance context',()=>{
 const graph=check()
 it('does not grow a new monolith silently',()=>{
  const a=farmAudit()
  expect(a.oversized).toEqual([])
  expect(a.docBytes).toBeLessThan(10000)
 })
 it('counts distinct targets and catches concentration of UI dependencies',()=>{
  const {outgoing}=farmLinks(graph)
  const count=(file:string)=>outgoing.find(r=>r.file==='modules/farm/'+file)?.count
  expect(count('pasture.ts')).toBeLessThanOrEqual(11)
  expect(count('farm-state.ts')).toBeLessThanOrEqual(11)
  expect(count('Screen.vue')).toBeLessThanOrEqual(22)
  expect(count('Panel.vue')).toBeLessThanOrEqual(15)
  const small=farmLinks(new Map([['modules/farm/a.ts',['modules/farm/b.ts','modules/farm/b.ts']]]))
  expect(small.outgoing[0].count).toBe(1)
  expect(small.incoming[0].count).toBe(1)
  expect(context(graph,'farm/audit').join(' ')).toContain('Прямые зависимости')
 })
 it('returns an overview rather than a full import graph',()=>{
  const text=context(graph,'farm').join('\n')
  expect(text).toContain('farm/audit')
  expect(text).not.toContain('src/modules/farm/Screen.vue →')
  expect(text.length).toBeLessThan(2500)
 })
 it('routes production and save subfiles to the appropriate focused tests',()=>{
  const prod=context(graph,'farm/production').join('\n')
  expect(prod).toContain('src/modules/farm/production.ts')
  expect(prod).toContain('tests/farm-production.test.ts tests/farm-perks.test.ts')
  expect(prod).not.toContain('tests/farm-save.test.ts')
  const save=context(graph,'farm/save-economy').join('\n')
  expect(save).toContain('src/modules/farm/save-economy.ts')
  expect(save).toContain('tests/farm-save.test.ts')
  expect(save).not.toContain('tests/farm-long-run.test.ts')
 })
 it('routes a feature to its rule owner and accepts explicit UI filenames',()=>{
  expect(context(graph,'farm/animals').join('\n')).toContain('Читай: src/modules/farm/herd.ts')
  expect(context(graph,'farm/Animals.vue').join('\n')).toContain('Читай: src/modules/farm/Animals.vue')
  expect(context(graph,'farm/specials').join('\n')).toContain('Читай: src/modules/farm/special-orders.ts')
  expect(context(graph,'farm/apiary').join('\n')).toContain('Читай: src/modules/farm/apiary.ts')
  expect(context(graph,'farm/breeding').join('\n')).toContain('Читай: src/modules/farm/breeding.ts')
  expect(context(graph,'farm/collections').join('\n')).toContain('Читай: src/modules/farm/collections.ts')
 })
})
