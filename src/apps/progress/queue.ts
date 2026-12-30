// One queue per profile. A failed write rejects its caller, but does not block later jobs.
export function writeQueue(){
 let tail=Promise.resolve()
 function enqueue<T>(work:()=>Promise<T>){
  const job=tail.then(work)
  tail=job.then(()=>{},()=>{})
  return job
 }
 return {enqueue,idle:()=>tail}
}
