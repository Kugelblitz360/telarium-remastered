// Link assets obtained locally. Allocate catalog records before rewriting
// TRILL, since the text, renderer and save patches all need final addresses.

import {dragonCowl} from './dragon-cowl.mjs'
import {guardRamaGet} from './rama-fix.mjs'
import {amazonText,backpack} from './amazon-text.mjs'
const gameData=(g,f)=>g==='amazon'?amazonText(f):g==='dragonworld'?dragonCowl(f):otherData(g,f)
import {fontHooks} from './font-hooks.mjs'
import {payload as otherData} from './perry-fix.mjs'
import {native} from './native.mjs'
import {journal} from './saves.mjs'
import {accelerate} from './accelerate.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync as run} from 'node:child_process'
import {games,source,bin} from './games.mjs'
const baseOnly=process.argv.includes('--baseline'),prefix=process.argv.slice(2).find(a=>!a.startsWith('--'))||''
for(const g of games.filter(x=>x.startsWith(prefix))){
 const {root,files,cfg,excluded,k,t}=source(g),{old}=cfg
 const b=root+(baseOnly?'baseline/':'build/'),rom=Buffer.alloc(1048576,255),seen=new Map()
 fs.mkdirSync(b,{recursive:true})
 let p=0x8000,r=0x4040
 for(const f of files){
 // BASIC bootstrap only. Preserve its bytes with a name that fits the catalog.
 if(g=='treasure-island'&&f.name=='TREASURE ISLAND')f.name='TI.BOOT'
 assert(f.name.length<=12)
 if(!seen.has(f.sha)){seen.set(f.sha,p);gameData(g,f).copy(rom,p);p+=f.bytes}
 f.pos=seen.get(f.sha)
 rom.fill(0,r,r+20);rom[r]=f.side;rom.write(f.name,r+2,'latin1')
 rom.writeUIntLE(f.pos,r+14,3);rom.writeUInt16LE(f.bytes,r+17);rom[r+23]=f.name.length
 f.record=r;r+=24
 }
 assert(r<=0x8000&&p<0xc0000)
 rom.write('SAL-EF01',0x4000);rom.writeUInt16LE(files.length,0x4008)
 const offset=files.find(f=>f.name=='TRILL').pos+6
 const volt=t.indexOf("volt"),check=volt-181
 const volume=old?t.readUInt16LE(t.indexOf(Buffer.from([172,check&255,check>>8]))-2):t.readUInt16LE(volt-293)
 // Amazon's older TRILL calls the same disk-presence check before
 // switching back to side A for an arcade overlay. All sides are resident.
 // Return true after the VM frame prologue, keeping open/read errors live.
 if(g==='amazon'){
   backpack(t)
   assert.equal(t.subarray(check,check+8).toString('hex'),'20677cfaff8e315f')
   t.set([0x41,0xcf],check+5)
 }
 if(g==='rendezvous-with-rama')guardRamaGet(t)
 if(!old){assert.equal(t[volt-285],142);t.set([65,207],volt-285)}
 const defs={withfont:+!baseOnly,fontdelta:old?0x11b:0,perry:Number(g==='perry-mason'),fast:0,trillbank:offset>>14,trillsrc:32768+(offset&16383),trillsize:t.length-0x1900,indexend:r+0x4000,volume,
 ...old?{handles:0x380,base:0x400,pages:24,glyphs:0x18cc,ioaddr:0xe1b,iolimit:0x13a2,alloc:0x13d3,release:0xe06,status:0x13a8,clearerr:0x13a2,lookup:0x13bb,minusone:0x13af}:
 {handles:0x210,base:0x340,pages:25,glyphs:0x188e,ioaddr:0xccb,iolimit:0x12ee,alloc:0x1357,release:0x1345,status:0x12f4,clearerr:0x12ee,lookup:0x1307,minusone:0x12fb}}
 const apply=baseOnly?()=>{}:accelerate(g,t,rom,files,p,b,defs)
 fs.writeFileSync(b+'boot.tas',Object.entries(defs).map(([k,v])=>k+'='+v).join('\n')+'\n.include "../../telarium/boot.tas"\n')
 run(process.env.TASS,['-q','-b','-B','-l',b+'cart.lbl','-o',b+'cart.bin',b+'boot.tas'],{stdio:'inherit'})
 const code=fs.readFileSync(b+'cart.bin'),labels=fs.readFileSync(b+'cart.lbl','utf8')
 function sym(key){const line=labels.split('\n').find(s=>s.split(/\s/)[0]===key);assert(line,key);return Number(line.split('=')[1].trim().replace('$','0x'))}
 apply(sym)
 journal(g,t,rom,b,old)
 if(!baseOnly)native(t,b)
 if(g==='perry-mason'){
   // $730D loads the exit callback from a zero word in the game state.
   // Redirect just this read to a constant next to the restart routine.
   assert.equal(t.subarray(0x730d,0x7311).toString('hex'),'a4ab83dd')
   t.writeUInt16LE(sym('exitVector'),0x730e)
 }
 if(!baseOnly)(await import('./inventory.mjs')).inventory(g,t,b)
 t.copy(rom,offset,0x1900)
 // Rama has a second TRILL used when returning from the side B arcade files.
 // Carry runtime patches across, preserving the four original branding bytes.
 for(const f of files.filter(x=>x.name=='TRILL'&&x.side!==65)){
 const first=files.find(x=>x.name=='TRILL').data
 assert.equal(f.bytes,first.length)
 for(let i=6;i<f.bytes;i++){
 const a=i+0x1900-6
 if(first[i]!==f.data[i]){assert(a>=0x5a21&&a<=0x5a24);assert.equal(t[a],first[i])}
 else rom[f.pos+i]=t[a]
 }
 }
 k.copy(rom)
 code.copy(rom,8192,0,1024)
 code.copy(rom,16384-6,506,512)
 code.copy(rom,defs.ioaddr-defs.base,1024,1024+sym('ioend')-defs.ioaddr)
 if(!baseOnly){
  assert(code.length<=0x1d00&&code.length>0x1b00)
  assert(rom.subarray(0x3600,0x3d00).every(x=>x===255))
  code.copy(rom,0x3600,0x1600)
  assert(sym('batchbase')===defs.base+0xc0)
  code.copy(rom,0xc0,0x1000,0x1000+sym('batchend')-sym('batchbase'))
  fontHooks(rom,defs,sym)
 }
 for(const [i,name] of ['efopen','efclose','efread','efseek','efdeny','efdeny','eftell','efdeny','efdeny'].entries()){
 const a=0x18+3*i;assert.equal(rom[a],76);rom.writeUInt16LE(sym(name),a+1)
 }
 // TRILL's arcade overlay manager bypasses the platform jump table.
 // Retain its relocation, machine-code call and TRILL recovery logic.
 const direct=old?[0x168c,0x1775,0x1788,0x181e,0x1831]:[0x1649,0x1732,0x1745,0x17e0,0x17f3]
 for(const [i,pc] of direct.entries()){
 const seek=i===2||i===4,a=pc-defs.base
 assert.equal(rom[a],32);assert.equal(rom.readUInt16LE(a+1),k.readUInt16LE(seek?0x22:0x1f))
 rom.writeUInt16LE(sym(seek?'efseek':'efread'),a+1)
 }
 fs.writeFileSync(b+'flash.bin',rom)
 fs.writeFileSync(b+'map.json',JSON.stringify({defs,p,excluded,files:files.map(({data,...f})=>f)},null,1))
 const crt=b+g+'.crt'
 run(bin+'cartconv.exe',['-t','32','-i',b+'flash.bin','-o',crt,'-n',g==='treasure-island'?'EasyFlash':g.toUpperCase()])
 run(bin+'cartconv.exe',['-c',crt])
 console.log(g,files.length,p,excluded.length)
}
