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
 patch(delta?0x9fe:0x8f3,delta?'20e30a':'20c809',jsr('batchclear'))
 patch(0xaa9+delta,'20e4ff',jsr('batchkey'))
 patch(0xab5+delta,'a5c64c',jmp(sym('batchpoll')))
 // The bitmap writer leaves a small area for the color RAM write stub.
 patch(0xb26+delta,'a002b104a8b9',[...jsr('batchemit'),...jmp(0xb3b+delta),
    0x78,0xe6,1,0xe6,1,0x91,0x56,0xc6,1,0xc6,1,0x58,0x60])
 patch(0xc2d+delta,delta?'20e30a':'20c809',jmp(sym('request')))
 const loop='a900855da028b156a0009156a45da208b1509152c8cad0f8c65bf013c000d004e651e653845de656d002e6574c'+(delta?'4f0d':'340c')
 patch(0xc30+delta,loop+'18a554694085548552a55569018555855318a55269408550a55369018551a55c855b18a558692885588556a559690085598557c65af0034c'+(delta?'4b0d':'300c'),rom.subarray(0x3700,0x3700+105))
 patch(0xca3+delta,'a55ea0009156',[...jsr('blank'),...jmp(0xca9+delta)])
 patch(0xcab+delta,'a208a9559152',[...jsr('fillblank'),...jmp(0xcb5+delta)])
}
