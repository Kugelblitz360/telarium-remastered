import {story} from './story-fixes.mjs'
// Adjust the two count predicates in D111. This is a rule edit, not a
// change to the global comparison operator or the inventory layout.

import assert from 'node:assert/strict'
// D111 has two related tests for the handoff and fallback reply.
// Match D2's WEAR COWLS rule. SAL 06 is equality, 07 is >=.
export function dragonCowl(file){
 if(file.name!=='D111')return story(file.name,file.data)
 const {data,sha}=file
 assert.equal(sha,'ade49cc1eae8985cf1a5e1e527f6b4b492973a0ca1504ae0b2b54d90e7649f52')
const strings=13+data.readUInt16LE(11),code=strings+2+2*data.readUInt16LE(strings)
assert.equal(code,1607)
const positions=[481,514].map(i=>code+i)
for(const j of positions)assert.equal(data.subarray(j,j+3).toString('hex'),'060703')

 const patched=Buffer.from(data)
 for(const j of positions)patched[j]=7
 return patched
}
