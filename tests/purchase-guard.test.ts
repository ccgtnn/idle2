import {effectScope} from 'vue'
import {afterEach,expect,it,vi} from 'vitest'
import {usePurchaseGuard} from '../src/apps/progress/purchase-guard'

afterEach(()=>{vi.useRealTimers()})

it('guards the next price for 400 ms after success and clears the timer on leaving',()=>{
 vi.useFakeTimers()
 const scope=effectScope()
 const {cooling,purchased}=scope.run(usePurchaseGuard)!
 expect(cooling.value).toBe(false)
 purchased()
 vi.advanceTimersByTime(120)
 expect(cooling.value).toBe(true)
 vi.advanceTimersByTime(279)
 expect(cooling.value).toBe(true)
 vi.advanceTimersByTime(1)
 expect(cooling.value).toBe(false)
 purchased()
 scope.stop()
 expect(vi.getTimerCount()).toBe(0)
})
