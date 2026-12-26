// Find the text, parser and picture call sites before mutating TRILL.
// Return a linker callback because native addresses arrive after assembly.

import {match} from './compare.mjs'
import {decode} from './picture-codec.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
export function accelerate(g,t,rom,files,p,b,defs){
 const word=a=>t.readUInt16LE(a)
 function locate(a,min=60){const [x,s]=match(t,a);assert(s>=min,[g,a,x,s].join(' '));return x}
 const scanaddr=locate(0x682f),parseaddr=locate(0x30ff),span=locate(0x6708),pic=locate(0x6a4b)
 const upper=t.indexOf(Buffer.from('a008008b61c5','hex'))-5,len=locate(0x4ad2,18)
 const old=defs.base==1024,dict=old?0:locate(0x4d94)
 assert(t[upper]==32&&t[len]==32&&t[scanaddr]==32&&t[scanaddr+117]==207&&t[parseaddr+92]==207)
 assert.equal(t.subarray(len+3,len+13).toString('hex'),'feff0c2b0bd02bd1d3d8')
 assert.equal(word(span+4),span+77)
 const gfxvars=word(pic+56)
 // Oz omits a duplicated pointer between the leading pointer and the dimensions.
 defs.gfxshift=g==='wizard-of-oz'?2:0
 Object.assign(defs,{fast:4,glyphwriter:old?0xbd5:0xaba,gfxmode:word(pic+6),gfxclear:word(pic+1),gfxvars})
 const ptab=word(parseaddr+7),pkeys=word(parseaddr+37),pvalues=word(parseaddr+52),pdelta=(word(parseaddr+71)-ptab+1)&65535
 const args={scanaddr,parseaddr,ptab,pkeys,pvalues,pdelta}
 run(process.env.TASS,['-q','-B','-n','-o',b+'inline.bin',...Object.entries(args).flatMap(([k,v])=>['-D',k+'='+v]),'inline.tas'],{stdio:'inherit'})
 const patch=fs.readFileSync(b+'inline.bin')
 for(let j=0;patch.readUInt16LE(j);){
 const n=patch.readUInt16LE(j),a=patch.readUInt16LE(j+2);assert([scanaddr,parseaddr].includes(a));patch.copy(t,a,j+4,j+4+n);j+=4+n
 }
 const cache=new Map(),pics=[]
 for(const f of files){
 const d=f.data
 if(!d[4]||!d[5]||d[4]>192||d[5]>160||d[4]%8||d[5]%4||d[8]!=d[4]||d[9]!=d[5])continue
 let plane
 try{plane=decode(d).planes}catch{try{plane=decode(d.subarray(0,-1)).planes}catch{continue}}
 const w=d[5]/4,h=d[4]/8
 if(plane.some((v,i)=>v.length!=w*h*(i==2?8:1)))continue
 pics.push(f.name)
 const n=w*h*10+1
 if(!cache.has(f.sha)){
 let q=p
 if((q&16383)+n>16384)q=(q+16383)&~16383
 if(q+n>0xc0000){
 q=Math.max(0xc2000,q)
 if(n>8192)continue
 if((q&16383)<8192)q=(q&~16383)+8192
 if((q&16383)+n>16384)q=(q&~16383)+24576
 if(q+n>rom.length)continue
 }
 cache.set(f.sha,q);p=q
 rom[p++]=plane[0].at(-1)>>4
 for(let y=0;y<h;y++)for(const [i,v] of plane.entries()){
 const step=i==2?8:1
 for(let x=0;x<w;x++)for(let line=0;line<step;line++)rom[p++]=v[(x*h+y)*step+line]
 }
 }
 rom.writeUIntLE(cache.get(f.sha),f.record+20,3)
 }
 console.log(g,'pictures',cache.size,'of',pics.length,'end',p.toString(16))
 return sym=>{
 const addr=x=>[x&255,x>>8]
 t.set([172,...addr(sym('fastspan'))],span)
 t.set([76,...addr(sym('fastupper'))],upper)
 t.set([76,...addr(sym('fastlen'))],len)
 if(dict)t.set([172,...addr(sym('fastmatch')),215,...addr(dict+95),214,...addr(dict+181)],dict)
 t.set([172,...addr(sym('batchpicture')),174,6,215,...addr(pic+169)],pic)
 fs.writeFileSync(b+'speed.json',JSON.stringify({span,upper,len,pic,dict,...args,cached:cache.size,pics,end:p},null,1))
 }
}
