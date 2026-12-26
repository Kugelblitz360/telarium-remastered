// Patch TRILL before packing. Addresses are tied to the media.json hashes.
// Each entry identifies VM loop, fall-through print, end-of-list, locations,
// FP-relative cursor expressed as SP offset, count, carried value, dictionary.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const maps={
 'dragonworld':[0x23e0,0x23f4,0x23ff,0x8801,8,48,255,0x53a8,0x511a],
 'nine-princes-in-amber':[0x1e7f,0x1e96,0x1eaa,0x848e,2,15,255,0x56e9,0x545b],
 'fahrenheit-451':[0x264e,0x2662,0x2677,0x814d,0,33,1,0x4d94,0x4b06],
 'perry-mason':[0x1e43,0x1e56,0x1e6b,0x806d,0,12,1,0x54f5,0x5267],
 'wizard-of-oz':[0x1e35,0x1e4a,0x1e5f,0x7cb3,0,18,51,0x458b,0x42fd],
 'treasure-island':[0x1f55,0x1f69,0x1f7e,0x780f,0,20,1,0x44dd,0x424f]
}
export function inventory(g,t,b){
 let defs
 const word=a=>t.readUInt16LE(a)
 if(maps[g]){
  const [loop,hit,finish,locations,slot,limit,carried,dict,search]=maps[g]
  const backwards=+(carried===255)
  assert.equal(t[hit-3],0xd8)
  assert.equal(word(hit-2),finish-3)
  assert.equal(t[finish-3],0xd6)
  assert.equal(word(search+4),search+70)
  assert.equal(t.subarray(search,search+4).toString('hex'),'0a1bc6d8')
  assert(t.subarray(loop,hit).includes(Buffer.from([locations&255,locations>>8])))
  assert.equal(t.subarray(dict+9,dict+15).toString('hex'),'d085f3d1d328')
  defs={early:0,loop,hit,finish,locations,slot,limit,carried,cave:dict+9,search,backwards}
 }else{
  assert(['amazon','rendezvous-with-rama'].includes(g))
  const search=g==='amazon'?0x3712:0x450f
  assert.equal(t[search],32)
  assert.equal(t[search+86],207)
  assert.equal(t[0x1d89],76)
  assert.equal(t[g==='amazon'?0x3876:0x4673],76)
  assert.equal(t[search+34],0x8c)
  assert.equal(t[search+83],0x8a)
  for(const [pc,signature] of g==='amazon'?
      [[0x4f34,'098b22c2d8534f0955'],[0x4f74,'098b22c2d8934f0955']]:
      [[0x582a,'0b8b16c2d850580bd2']])
    assert.equal(t.subarray(pc,pc+9).toString('hex'),signature)
  // Fail the build if a future native VM overlay grows into these gaps.
  const native=fs.readFileSync(b+'native.bin')
  for(let i=0;native.readUInt16LE(i);){
   const n=native.readUInt16LE(i),pc=native.readUInt16LE(i+2)-0x1ae0
   for(const [lo,hi] of [[47,75],[114,136],[151,167],[205,245]])
     assert(pc+n<=lo||pc>=hi,'native VM overlaps inventory')
   i+=4+n
  }
  defs={early:1,jungle:+(g==="amazon"),search,table:word(search+6),extra:word(search+35),fallback:word(search+84),cave:0x1d8c,spare:g==="amazon"?0x3879:0x4676}
 }
 const file=b+'inventory.bin'
 execFileSync(process.env.TASS,['-q','-n','-l',b+'inventory.lbl','-o',file,...Object.entries(defs).flatMap(([k,v])=>['-D',k+'='+v]),fileURLToPath(new URL('./inventory.tas',import.meta.url))],{stdio:'inherit'})
 const patch=fs.readFileSync(file)
 for(let j=0;patch.readUInt16LE(j);){
  const n=patch.readUInt16LE(j),x=patch.readUInt16LE(j+2)
  assert(x>=0x1900&&x+n<=t.length)
  patch.copy(t,x,j+4,j+4+n);j+=4+n
 }
}

