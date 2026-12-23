export const minute=60000
// Yekaterinburg UTC+5, day boundary 04:00 local.
export const day=(t:number)=>new Date(t+60*minute).toISOString().slice(0,10)
export const clock=(t:number)=>new Date(t+300*minute).toISOString().slice(11,16)
// Civil date in Yekaterinburg, independent of the 04:00 game boundary.
export const calendarDate=(t:number)=>new Date(t+300*minute).toISOString().slice(0,10)
