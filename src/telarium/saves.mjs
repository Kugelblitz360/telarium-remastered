// Each profile identifies the SAVE menu, CREATE routine and I/O error
// handler, with an explicit end of state where the kernel needs it.

import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync as run} from 'node:child_process'
import {match} from './compare.mjs'
const profiles={
 'wizard-of-oz':[0x5008,0x4e06,0x8441],
 'treasure-island':[0x4f3d,0x4d3b,0x7f89],
 amazon:[0x76be,0x75dc,0x93f9,0x9a9d],
 'rendezvous-with-rama':[0x2671,0x24c5,0x8e6d,0x9412],
 'nine-princes-in-amber':[0x4d3d,0x4bed,0x8ecf],
 dragonworld:[0x5eaa,0x5ca8,0x91a4],
 'perry-mason':[0x4b49,0x49f9,0x8a6b]
}
export function journal(g,t,rom,b,old){
 const [menu,createaddr,ioerror,end]=profiles[g],word=a=>t.readUInt16LE(a)
 const serializer=old?word(menu+472):match(t,0x8111,44)[0]
 const read=old?word(menu+562):serializer-246
 const framehandler=word(menu+1)
 assert.equal(t[menu],32);assert.equal(word(createaddr+1),framehandler)
 assert.equal(t[serializer],32);assert.equal(word(serializer+1),framehandler)
 const statefrom=old?word(0x1e6c):word(serializer+21),stateto=end||t.length
 const clockaddr=old?word(serializer+33):word(serializer+26)
 const pad=Number((statefrom&255)<=35)
 const recordpages=(stateto>>8)-(statefrom>>8)+1+pad,maxpage=recordpages*Math.floor(255/recordpages)
 const slotoff=old?0x5f-t[menu+3]:0,commentoff=old?slotoff+1:15
 const cfg={legacy:+old,ioerror,statefrom,stateto,clockaddr,recordpages,maxpage,slotoff,commentoff,slotcount:10}
 assert((stateto&255)&&maxpage/recordpages>10)
 cfg.pad=pad
 function assemble(name,defs){
 const f=b+name
 fs.writeFileSync(f+'.tas',Object.entries(defs).map(([k,v])=>k+'='+v).join('\n')+'\n.include "../../telarium/'+name+'.tas"\n')
 run(process.env.TASS,['-q','-B','-n','-l',f+'.lbl','-o',f+'.bin',f+'.tas'],{stdio:'inherit'})
 const bytes=fs.readFileSync(f+'.bin')
 for(let j=0;bytes.readUInt16LE(j);){
 const n=bytes.readUInt16LE(j),a=bytes.readUInt16LE(j+2)
 if(name=='swap')bytes.copy(t,a,j+4,j+4+n)
 else bytes.copy(rom,a>=0xdf00?0x2800+a-0xdf00:0x2400+a-0xc000,j+4,j+4+n)
 j+=4+n
 }
 const labels=fs.readFileSync(f+'.lbl','utf8').trim().split('\n')
 return k=>Number(labels.find(l=>l.split(/\s/)[0]==k).split('=')[1].trim().replace('$','0x'))
 }
 const j=assemble('journal',cfg),s=assemble('swap',{withfont:+!b.endsWith('/baseline/'),framehandler,createaddr,directory:j('directory'),save:j('save'),restore:j('restore')})
 const addr=x=>[x&255,x>>8],call=n=>[172,...addr(s(n))],go=x=>[214,...addr(x)]
 if(old){
 assert.equal(t[menu+67],96)
 t.set([...call('listgames'),...go(menu+67)],menu+5)
 t.set([...call('storegame'),216,...addr(menu+479),...go(menu+494)],menu+424)
 // Original restore ends by reloading the clock. Keep that call and the menu cleanup.
 t.set([...call('loadgame'),...t.slice(serializer-12,serializer-4),...go(menu+566)],serializer+5)
 t.set(go(serializer+5),menu+551)
 }else{
 t.set([...call('listgames'),...go(menu+179)],menu+36)
 t.set([...call('storegame'),216,...addr(menu+644),...go(menu+659)],menu+579)
 t.set([65,...go(read+28)],read+15)
 t.set([...call('loadgame'),...go(read+139)],read+123)
 }
 fs.writeFileSync(b+'save.json',JSON.stringify({...cfg,menu,createaddr,serializer,read,list:s('listgames'),store:s('storegame'),load:s('loadgame')},null,1))
}
