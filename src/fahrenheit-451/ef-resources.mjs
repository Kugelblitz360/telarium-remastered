import {story} from '../telarium/story-fixes.mjs'
// Lay out unique PRGs once, retaining a record for each logical alias.
// Test reads across chip boundaries before installing executable code.

// Logical EasyFlash bank order: 8 KiB ROML then 8 KiB ROMH per bank.
// Data-only image. No reset vector, EAPI, loader patch or save implementation.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {disk,hash,file} from './compare.mjs'
import {decode} from './picture-codec.mjs'
const out='analysis/resources/'
fs.mkdirSync(out,{recursive:true})
const bank=16384,page=8192,record=24,header=64,rawStart=2*bank,cacheStart=32*bank,saveStart=48*bank
const image=Buffer.alloc(64*bank,255)
const catalog=image.subarray(bank,bank+page)
const kinds=['opaque','image','module','sound','volume','boot','vocabulary','directory']
const boot=new Set(['DISK','STAGE2','LOADSCRN.TXT','TRILL','KERN_C64'])
function kind(name,a){
 if(boot.has(name))return 5
 if(name==='VOLT')return 4
 if(name==='F451.V')return 6
 if(name==='DIR')return 7
 if(a.toString('hex',2,9)==='530ae74e010900')return 2
 if(/^F[0-9]+$/.test(name))return 1
 if(name==='TRILLIUM'||/^F4/.test(name)){
  assert.equal(a.readUInt16LE(2),a.length-2,name)
  return 3
 }
 return 0
}
let pos=rawStart,fast=cacheStart,source=0
const blobs=new Map(),entries=[],keys=new Set()
for(const side of 'ABCD'){
 const d=disk('T0'+side)
 for(const x of d.files){
  const data=story(x.name,x.data),sha=hash(data)
  const {name,type}=x,key=side+':'+name
  assert(!keys.has(key)&&name.length<=12&&name===name.toUpperCase())
  keys.add(key)
  assert.equal(x.status,'OK')
  assert.equal(hash(x.data),x.sha)
  source+=data.length
  const tag=kind(name,data)
  if(!blobs.has(sha)){
   const raw=pos
   pos+=data.length
   assert(pos<=cacheStart)
   data.copy(image,raw)
   let cache=0xffffff
   if(tag===1){
    const {height,width,planes}=decode(data)
    cache=fast
    const decoded=Buffer.concat(planes)
    assert(fast+4+decoded.length<=saveStart)
    image[fast++]=height
    image[fast++]=width
    image.writeUInt16LE(planes[2].length,fast)
    fast+=2
    decoded.copy(image,fast)
    fast+=decoded.length
   }
   blobs.set(sha,{raw,cache,tag})
  }
  const {raw,cache,tag:existing}=blobs.get(sha)
  assert.equal(existing,tag)
  assert(image.subarray(raw,raw+data.length).equals(data))
  entries.push({name,side,type,sha,raw,cache,tag,length:data.length})
 }
}
assert(header+entries.length*record<=page)
catalog.write('F451EF01',0,'ascii')
catalog.writeUInt16LE(entries.length,8)
catalog[10]=record
catalog[11]=header
catalog.writeUInt32LE(pos,12)
catalog.writeUInt32LE(fast,16)
let csv=['row,side,name,kind,bank_hex,window_hex,offset_hex,bytes,cache_offset_hex,sha256']
const hex=n=>n.toString(16).padStart(2,'0')
for(const [i,e] of entries.entries()){
 const {side,type,name,raw,length,tag,cache,sha}=e
 const row=catalog.subarray(header+i*record,header+(i+1)*record)
 row.fill(0)
 row[0]=side.charCodeAt(0)
 row[1]=type
 row.write(name,2,'ascii')
 row.writeUIntLE(raw,14,3)
 row.writeUInt16LE(length,17)
 row[19]=tag
 row.writeUIntLE(cache,20,3)
 row[23]=name.length
 csv.push([i,side,name,kinds[tag],hex(raw>>14),hex(0x8000+(raw&0x3fff)),hex(raw),length,cache===0xffffff?'':hex(cache),sha].join(','))
}
// Read the actual binary back, independently parsing the rows and splitting
// every request at a ROM chip boundary, even within the same 16 KiB bank.
const path=out+'F451-data-only.bin'
fs.writeFileSync(path,image)
const rom=fs.readFileSync(path)
function fetch(offset,size){
 assert(offset>=bank&&offset+size<=saveStart)
 const result=Buffer.alloc(size)
 for(let copied=0;copied<size;){
  const b=offset>>>14,chip=offset>>>13&1,addr=offset&8191
  const physical=(b*2+chip)*8192+addr,n=Math.min(size-copied,8192-addr)
  rom.copy(result,copied,physical,physical+n)
  copied+=n
  offset+=n
 }
 return result
}
const index=fetch(bank,8192)
assert.equal(index.toString('ascii',0,8),'F451EF01')
const found=new Map()
for(let i=0;i<index.readUInt16LE(8);i++){
 const row=index.subarray(index[11]+index[10]*i)
 const key=String.fromCharCode(row[0])+':'+row.toString('ascii',2,2+row[23])
 assert(!found.has(key))
 found.set(key,row)
}
let splits=0,images=0
for(const side of 'ABCD')for(const x of disk('T0'+side).files){
 const row=found.get(side+':'+x.name)
 const off=row.readUIntLE(14,3),size=row.readUInt16LE(17)
 assert.equal(row[1],x.type)
 assert(fetch(off,size).equals(story(x.name,x.data)))
 if((off>>13)!==((off+size-1)>>13))splits++
 // Logical reads hide the two-byte PRG prefix.
 let cursor=2
 for(const n of [4,1,252,254,256,1024,65535]){
  const count=Math.min(size-cursor,n)
  assert(fetch(off+cursor,count).equals(story(x.name,x.data).subarray(cursor,cursor+count)))
  cursor+=count
 }
 assert.equal(cursor,size)
 if(row[19]===1){
  const start=row.readUIntLE(20,3),hdr=fetch(start,4)
  const {height,width,planes}=decode(x.data)
  assert.equal(hdr[0],height)
  assert.equal(hdr[1],width)
  assert.equal(hdr.readUInt16LE(2),planes[2].length)
  assert(fetch(start+4,height*width/16+hdr.readUInt16LE(2)).equals(Buffer.concat(planes)))
  images++
 }else assert.equal(row.readUIntLE(20,3),0xffffff)
}
for(const line of file('T0A','DIR').data.toString('ascii',2).trim().toUpperCase().split(/\r?\n/))assert(found.has(line))
for(const section of [rom.subarray(0,bank),rom.subarray(saveStart)])assert(section.every(x=>x===255))
const result={entries:entries.length,unique:blobs.size,source,stored:pos-rawStart,rawEnd:hex(pos),indexUsed:header+record*entries.length,cache:fast-cacheStart,cacheEnd:hex(fast),images,splits,sha256:hash(rom)}
console.log(result)
fs.writeFileSync(out+'index.csv',csv.join('\n')+'\n')
fs.writeFileSync(out+'layout.json',JSON.stringify(result,null,2)+'\n')
