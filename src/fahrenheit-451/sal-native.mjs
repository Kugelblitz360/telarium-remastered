// Construct sparse native patches for the verified 2.40 interpreter.
// Install them only after the cartridge has placed TRILL in RAM.

import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {hash} from './compare.mjs'
// Compile the selected handler translations as sparse blocks. Emit a
// one-shot installer in unused bank-zero ROMH, separate from packed TRILL.
export function install(rom,trill,fast,cachetarget){
 assert.equal(hash(trill),'55da56da370bad3c6f87b79510cf9a998cf66c6b5682991c80c98a3735e211b9')
 // Recognize TRILL's byte-variable predicate idiom. Compile the VM
 // comparison and its two branch continuations into a direct 6502 test.
 const asm=[]
 for(const op of [0x11,0x12]){
  const addr=trill.readUInt16LE(0x896d-0x1900+op*2),off=addr-0x1900
  const body=trill.toString('hex',off,off+38)
  const m=/^200475feffac583f2bacec3eb30b8c8787bbd38cff00dab4(c0|c1)d8(....)ace43dd6(....)aca73dcf$/.exec(body)
  assert(m,body)
  assert.equal(Buffer.from(m[2],'hex').readUInt16LE(),addr+34)
  assert.equal(Buffer.from(m[3],'hex').readUInt16LE(),addr+37)
  asm.push('*=$'+addr.toString(16),' jsr bytecompare',' '+(m[1]==='c0'?'beq':'bne')+' passed',' jmp failed','.cerror * > '+(addr+38)+',"predicate overflow"')
 }
 fs.writeFileSync('build/predicates.tas',asm.join('\n')+'\n')
 execFileSync(process.env.TASS,['-q','-B','-n','-l','build/sal.lbl','-o','build/sal.bin','src/sal.tas'],{stdio:'inherit'})
 const blocks={},loader=[]
 const inputs=['sal']
 if(fast>=6){
  execFileSync(process.env.TASS,['-q','-B','-n','-D','lookup='+Number(fast>=7),'-o','build/vm.bin','src/vm.tas'],{stdio:'inherit'})
  inputs.push('vm')
 }
 if(fast>=8){
  const source='../c64_mc_aa_font.py'
  assert.equal(hash(fs.readFileSync(source)),'6b0a42d3e6804f5abc85da76ad2d201f9cbac80fbf5c207969425fda97448780')
  execFileSync(process.env.BUILD_PYTHON,['-I','-B','-c',"import runpy;from pathlib import Path;runpy.run_path('"+source+"')['export_charset'](Path('build/aa.bin'))"])
  execFileSync(process.env.TASS,['-q','-B','-n','-l','build/font.lbl','-D','cachetarget='+cachetarget,'-o','build/font.bin','src/font.tas'],{stdio:'inherit'})
  inputs.push('font')
 }
 if(fast===9){
  execFileSync(process.env.TASS,['-q','-B','-n','-l','build/save.lbl','-o','build/save.bin','src/save.tas'],{stdio:'inherit'})
  inputs.push('save')
 }
 const extra=[]
 for(const input of inputs){
 const a=fs.readFileSync('build/'+input+'.bin')
 let end=0
 for(let i=0;i<a.length-2;){
  const n=a.readUInt16LE(i),addr=a.readUInt16LE(i+2)
  assert(n&&addr>=end&&(addr+n<=0x8144||input==='font'||(input==='save'&&addr===0xdf00))&&i+n+4<=a.length)
  if(addr===0x400&&input==='font'){
   assert(addr+n<=0x85d)
   a.copy(rom,addr-0x340,i+4,i+4+n)
   i+=n+4
   continue
  }
  if(addr>=0xb600&&input==='font'){
   const dest=addr===0xb600?0x3600:0x3800+addr-0xd300
   assert(dest>=0x3600&&dest+n<=0x3d00)
   a.copy(rom,dest,i+4,i+4+n)
   i+=n+4
   continue
  }
  blocks[addr]=a.toString('hex',i+4,i+4+n)
  for(let j=0;j<n;j++)(input==='save'?extra:loader).push(0xa9,a[i+4+j],0x8d,(addr+j)&255,(addr+j)>>8)
  end=addr+n
  i+=n+4
 }
 }
 if(extra.length){
  extra.push(0x60)
  assert(extra.length<8192&&rom.subarray(0x6000,0x8000).every(b=>b===255))
  rom.set(extra,0x6000)
 }
 loader.push(0x60)
 assert(loader.length<=0x1200)
 rom.set(loader,0x2400)
 fs.writeFileSync('build/'+['native','vm','trill','font','save'][fast-5]+'.json',JSON.stringify(blocks,null,2))
}
