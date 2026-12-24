// Reorder decoded columns into VIC-II rows and keep each cached picture
// within one bank. Duplicate resource records share the same cache entry.

import assert from 'node:assert/strict'
import {decode} from './picture-codec.mjs'
// Replace the optional column cache only on the graphics build.
// Keep a single picture within one 16K EasyFlash bank, including F999.
export function raster(rom){
 const index=0x4000,packed=new Map()
 let p=0x80000,used=0,aliases=0
 rom.fill(255,p,0xc0000)
 for(let i=0;i<rom.readUInt16LE(index+8);i++){
  const r=index+64+i*24
  if(rom[r+19]!==1)continue
  aliases++
  const raw=rom.readUIntLE(r+14,3)
  const {height,width,planes}=decode(rom.subarray(raw,raw+rom.readUInt16LE(r+17)))
  const w=width/4,h=height/8,n=w*h*10
  assert(w<=40&&h<=24&&planes[0].length===w*h&&planes[1].length===w*h)
  assert.equal(planes[2].length,w*h*8-(rom.toString('ascii',r+2,r+2+rom[r+23])==='F75'?1:0))
  if(!packed.has(raw)){
   if((p&16383)+n+1>16384)p=Math.ceil(p/16384)*16384
   assert(p+n+1<=0xc0000)
   packed.set(raw,p)
   rom[p++]=planes[0].at(-1)>>4
   for(let y=0;y<h;y++)for(const [i,plane] of planes.entries()){
    const step=i===2?8:1
    for(let x=0;x<w;x++)for(let line=0;line<step;line++)
     rom[p++]=plane[(x*h+y)*step+line]??0
   }
   used+=n+1
  }
  const pos=packed.get(raw)
  rom.writeUIntLE(pos,r+20,3)
  // Compare every write of the disk's column stream to its row destination.
  for(const [i,plane] of planes.entries())for(const [j,value] of plane.entries()){
   const stride=i===2?8:1,x=Math.floor(j/(stride*h)),y=Math.floor(j/stride)%h
   assert.equal(rom[pos+1+y*w*10+i*w+x*stride+j%stride],value)
  }
  assert.equal(rom[pos],planes[0].at(-1)>>4)
  if(planes[2].length<w*h*8)assert.equal(rom[pos+n],0)
 }
 rom.write('F451EF02',index,'ascii')
 rom.writeUInt32LE(p,index+16)
 assert(rom.subarray(0xc0000).every(b=>b===255))
 console.log({aliases,images:packed.size,used,end:p.toString(16)})
}
