import type {Battle} from './combatState'

// Pre-0.9.3 runs secured the whole bag. Apply only to old snapshots.
export function migrateBag(f:Battle){
 if(f.bankedOre===undefined){f.banked=f.gold;f.bankedOre=f.ore}
}
