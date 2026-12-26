// Fahrenheit 451 build levels are cumulative. Level 9 includes the
// optimized VM, new renderer and journal. Feed its linker map to diskbuild.

import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
import assert from 'node:assert/strict'
import {file,hash} from './compare.mjs'
import './ef-resources.mjs'
fs.mkdirSync('build',{recursive:true})
const rom=fs.readFileSync('analysis/resources/F451-data-only.bin')
const kernel=file('T0A','KERN_C64').data.subarray(2)
const trill=file('T0A','TRILL').data.subarray(6)
const offset=rom.indexOf(trill)
assert(offset>16384)
const fast=Number(process.argv[2]||0),suffix=['','-Text','-Helpers','-Fast','-Raster','-Native','-VM','-Trill','-Font','-Save'][fast]
assert(suffix!==undefined)
if(fast>=4)(await import('./raster.mjs')).raster(rom)
const defs={fast,trillbank:offset>>14,trillsrc:32768+(offset&16383),trillsize:trill.length,indexend:0x8040+24*rom.readUInt16LE(0x4008)}
run(process.env.TASS,['-q','-b','-B','-l','build/cart.lbl','-o','build/cart.bin',...Object.entries(defs).flatMap(([k,v])=>['-D',k+'='+v]),'src/boot.tas'],{stdio:'inherit'})
const code=fs.readFileSync('build/cart.bin'),labels=fs.readFileSync('build/cart.lbl','utf8')
function sym(key){const line=labels.split('\n').find(s=>s.split(/\s/)[0]===key);assert(line,key);return parseInt(line.split('$')[1],16)}
kernel.copy(rom)
if(fast>=5)(await import('./sal-native.mjs')).install(rom,trill,fast,sym('drawcache'))
code.copy(rom,8192,0,1024)
code.copy(rom,16384-6,506,512)
code.copy(rom,0xccb-0x340,1024)
for(const [i,name] of ['efopen','efclose','efread','efseek','efdeny','efdeny','eftell','efdeny','efdeny'].entries()){
 const p=0x18+3*i
 assert.equal(rom[p],76)
 rom.writeUInt16LE(sym(name),p+1)
}
assert(rom.subarray(offset,offset+trill.length).equals(trill))
if(fast===9){
 const t=Buffer.concat([Buffer.alloc(0x1900),trill])
 ;(await import('../telarium/inventory.mjs')).inventory('fahrenheit-451',t,'build/')
 t.copy(rom,offset,0x1900)
}
fs.writeFileSync('build/flash'+suffix+'.bin',rom)
if(fast)fs.writeFileSync('build/hooks'+suffix+'.json',JSON.stringify(Object.fromEntries([...fast>=4?[['6a4b','drawcache']]:[],['6708','fastspan'],['682f','fastscan'],...fast>=3?[['4d94', 'fastmatch']]:[],...fast>1?[['4a82','fastupper'],['4ad2','fastlen']]:[]].map(([p,n])=>[p,sym(n)]))))
const cart=process.env.VICE_BIN+'/cartconv.exe',path='build/Fahrenheit451'+suffix+'.crt'
run(cart,['-t','32','-i','build/flash'+suffix+'.bin','-o',path,'-n','FAHRENHEIT 451 - 2.40'])
run(cart,['-c',path])
console.log(path,hash(fs.readFileSync(path)))
