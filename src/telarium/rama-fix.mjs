// Check the noun ID before indexing the item table. Preserve the VM stack
// and the existing response paths for ordinary nouns.

import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

// Both TRILL copies use the same GET handler. FP local 3 contains a
// zero-extended noun ID. Only IDs 0..21 index the location table.
// Keep the original refusal path and the setter's independent bounds check.
export function guardRamaGet(t){
 const start=0x5e8b,end=0x5ed1
 assert.equal(createHash('sha256').update(t.subarray(start,end)).digest('hex'),
 '445c36c3bc9b8444dc0401f12212863affdaecf8bfa64084df3fc5a10f5020d7')
 assert.equal(t.subarray(0x616e,0x617b).toString('hex'),'20237700000c8b16c5d780610c')
 const code=Buffer.concat([
   Buffer.from('0b8b16c2d8d15e','hex'), // local 3 < 22 or go to "That isn't here."
   t.subarray(start,0x5eb6),            // location check and successful pickup
   Buffer.from([0xcf]),                 // inline return instead of jump to return
   t.subarray(0x5eb9,0x5ec9),          // already carried?
   Buffer.from('d6d45e','hex')          // share final print and return
 ])
 assert.equal(code.length,end-start)
 code.writeUInt16LE(0x5ebe,7+0x5e9d-start)
 code.copy(t,start)
}
