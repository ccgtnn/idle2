import {it,expect} from 'vitest'
import {cardsHref,parseRoster,rosterFromBook} from '../src/apps/cards/roster'
it('serializes only owned hero IDs and stars; empty real roster never enables demo',()=>{
 const book={ssr46:{stars:5,level:200},ssr23:{stars:1,level:1}}
 const href=cardsHref(book)
 expect(parseRoster(href.slice(href.indexOf('#')))).toEqual([{id:'ssr46',stars:5},{id:'ssr23',stars:1}])
 expect(href).not.toContain('level')
 expect(parseRoster('#roster=%5B%5D')).toEqual([])
 expect(parseRoster('#roster=bad')).toEqual([])
 expect(parseRoster('')).toBeUndefined()
 expect(rosterFromBook(undefined)).toEqual([])
})
