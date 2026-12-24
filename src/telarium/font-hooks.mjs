// Translate kernel addresses to ROM offsets. Verify each instruction
// signature before redirecting the input and bitmap writer paths.

import assert from 'node:assert/strict'
// Install only on the two known kernels. The older layout shifts the clear
// routine by $10B and the later input, output and scroll routines by $11B.
export function fontHooks(rom,d,sym){
 const delta=d.fontdelta
 const call=(op,a)=>[op,a&255,a>>8]
 const jsr=n=>call(32,sym(n)),jmp=a=>call(76,a)
 function patch(pc,expected,bytes){
   const pos=pc-d.base
   assert.equal(rom.subarray(pos,pos+expected.length/2).toString('hex'),expected,pc.toString(16))
   rom.set(bytes,pos)
 }
 patch(delta?0x9fe:0x8f3,delta?'20e30a':'20c809',jsr('clear'))
 patch(0xaa9+delta,'20e4ff',jsr('getkey'))
 patch(0xab5+delta,'a5c64c',jmp(sym('available')))
 // The bitmap writer leaves a small area for the color RAM write stub.
 patch(0xb26+delta,'a002b104a8b9',[...jsr('emit'),...jmp(0xb3b+delta),
    0x78,0xe6,1,0xe6,1,0x91,0x56,0xc6,1,0xc6,1,0x58,0x60])
 patch(0xc34+delta,'a028b156a0009156',jmp(sym('scroll')))
 patch(0xca3+delta,'a55ea0009156',[...jsr('blank'),...jmp(0xca9+delta)])
 patch(0xcab+delta,'a208a9559152',[...jsr('fillblank'),...jmp(0xcb5+delta)])
}
