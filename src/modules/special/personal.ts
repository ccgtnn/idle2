import {journal} from './journal'
import {localFile} from '../../core/local-file'

export {default as Backup} from './Backup.vue'
export const personal=(today:string)=>journal(today,localFile('idle2.diary.personal'))
export const readOriginal=()=>localFile('idle2.diary.personal').read()
