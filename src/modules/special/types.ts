import type {Training} from './training'
export const levels=[1,2,3] as const
export type Importance=typeof levels[number]
export type RecordData =
 | {kind:'task', title:string, done:boolean, importance:Importance}
 | Training
 | {kind:'sleep', start:number, end:number}
export type Entry = RecordData & {id:number, date:string}
export const validEntryId=(id:number)=>Number.isSafeInteger(id)&&id>0&&id<Number.MAX_SAFE_INTEGER
export type Diary = readonly Entry[]
