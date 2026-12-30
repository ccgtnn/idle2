import {onScopeDispose,ref} from 'vue'

// Keep the next price out of reach of the same double tap, even after a fast commit.
export function usePurchaseGuard(){
 const cooling=ref(false)
 let timer:ReturnType<typeof setTimeout>|undefined
 onScopeDispose(()=>clearTimeout(timer))
 function purchased(){
  clearTimeout(timer)
  cooling.value=true
  timer=setTimeout(()=>{cooling.value=false},400)
 }
 return {cooling,purchased}
}
