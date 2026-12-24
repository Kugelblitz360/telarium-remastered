// Resolve numeric addresses for the VM, handler table and five operand
// readers. Validate their surrounding instructions before installing jumps.

import fs from 'node:fs'
import {match} from './compare.mjs'
import {execFileSync as run} from 'node:child_process'
import assert from 'node:assert/strict'
export function native(t,b){
 const word=a=>t.readUInt16LE(a),loc=(a,n)=>{let [x,k]=match(t,a);assert(k>=n);return x}
 const dispatchsite=loc(0x3b88,55),modezero=loc(0x3da7,50)-75
 const a=dispatchsite,modeentry=a+(t[a+86]==32?86:90)
 const ip=word(a+1),mode=word(a+26),modevalue=word(modeentry+6),traceflag=word(a+18),handlers=word(a+73),bytes=word(modeentry+92)
 assert.equal(t[a+77],221);assert.equal(t[a+81],164)
 assert.equal(mode,word(modezero+7))
 assert.equal(ip,word(modezero+81))
 assert.equal(t[modevalue+1],0)
 assert.equal((a+3)>>8,(a+17)>>8)
 const branch=loc(0x7795,70),nextop=word(branch+8),compact=+(t[nextop+4]==48)
 const smalllo=word(nextop+12),smallhi=word(nextop+17),biglo=word(nextop+41),bighi=word(nextop+46)
 const defs={dispatchsite,modezero,ip,mode,modevalue,handlers,traceflag,bytes,modeentry,branch,nextop,compact,smalllo,smallhi,biglo,bighi}
 const asm=Object.entries(defs).map(([k,v])=>k+'='+v)
 asm.push('.include "../../telarium/native.tas"','.include "../../telarium/vm-extra.tas"')
 const signature=Buffer.from('0000a4'+t.slice(a+1,a+3).toString('hex')+'d0a8'+t.slice(a+1,a+3).toString('hex')+'d1d38cff00dacf','hex')
 const readers=[]
 for(let i=t.indexOf(signature);i!=-1;i=t.indexOf(signature,i+1)){
 assert.equal(word(i-2),word(modezero+1))
 readers.push(i-3);asm.push('*='+ (i-3),' jmp operand')
 }
 assert.equal(readers.length,5)
 fs.writeFileSync(b+'native.tas',asm.join('\n')+'\n')
 run(process.env.TASS,['-q','-B','-n','-l',b+'native.lbl','-o',b+'native.bin',b+'native.tas'],{stdio:'inherit'})
 const patch=fs.readFileSync(b+'native.bin')
 for(let j=0;patch.readUInt16LE(j);){
 const n=patch.readUInt16LE(j),x=patch.readUInt16LE(j+2)
 assert(x>=0x1900&&x+n<=t.length);patch.copy(t,x,j+4,j+4+n);j+=4+n
 }
}
