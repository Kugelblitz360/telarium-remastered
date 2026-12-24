// Repair one local string reference without shifting the code section.

import assert from 'node:assert/strict'
// Repair ED_CR2.STR entry 33 in the cartridge copy only. String offsets
// are relative to the data area. The last unused NUL absorbs one byte.
export function payload(game,file){
 if(game!=='perry-mason'||file.name!=='ED_CR2.STR')return file.data
 const d=Buffer.from(file.data),b=d.subarray(2,-1)
 assert.equal(b.length,3474)
 assert.equal(b.readUInt16LE(0),44)
 const addr=i=>4+88+b.readUInt16LE(2+2*i)
 const at=addr(33)
 assert.equal(b.toString('latin1',at,at+8),'pmcrak2\0')
 assert.equal(b.readUInt16LE(b.length-2),0)
 b.copyWithin(at+3,at+2,b.length-1)
 b[at+2]=0x6e
 for(let i=34;i<44;i++)b.writeUInt16LE(b.readUInt16LE(2+2*i)+1,2+2*i)
 assert.equal(b.toString('latin1',at,addr(34)),'pmncrak2\0')
 return d
}
