// Pack payloads separately from the DOS bootstrap. Reverse the reserved
// track mapping when updating the BAM. Never allocate the directory track.

import fs from 'node:fs'
import {games,bin} from './games.mjs'
import {execFileSync as run} from 'node:child_process'
import assert from 'node:assert/strict'
const labels=f=>Object.fromEntries(fs.readFileSync(f,'utf8').trim().split(/\r?\n/).map(x=>x.split(/\s*=\s*/)).map(([k,v])=>[k,Number(v?.replace('$','0x'))]))
const bytes=a=>[a&255,a>>8]
for(let g of [...games,'fahrenheit-451'].filter(x=>x.startsWith(process.argv[2]||''))){
 const p='d81/'+g,b='../'+g+'/build/',f=g[0]=='f',r=fs.readFileSync(b+(f?'flash-Save':'flash')+'.bin'),ram=fs.readFileSync(p+'.ram')
 const c=labels(b+'cart.lbl'),cfg=f?{legacy:0,ioerror:0x8951,statefrom:0x7c70,stateto:0x8cde,clockaddr:0x84ce,commentoff:15,slotoff:0,list:0x57d8,store:0x5f80,load:0x5f05}:JSON.parse(fs.readFileSync(b+'save.json'))
 const data=Buffer.alloc(3160*256),savebase=2938
 let pos=328*256,files=[],map=new Map()
 for(let i=0;i<r.readUInt16LE(0x4008);i++){
 let a=16448+24*i,name=r.toString('latin1',a+2,a+2+r[a+23]),raw=r.readUIntLE(a+14,3),size=r.readUInt16LE(a+17)-2
 assert(size>=0)
 if(!map.has(raw)){map.set(raw,pos);r.copy(data,pos,raw+2,raw+2+size);pos+=size}
 files.push({name,side:r[a],at:map.get(raw),size})
 }
 // AMAZINT saves $50..$60 at $B362, which overlaps $B36C..$B372.
 // The slow disk path re-enters the damaged copy routine. Borrow the
 // resident sector scratch between IEC calls instead (no I/O in these loops).
 if(g==='amazon'){
   const a=files.find(x=>x.name==='AMAZINT').at
   for(const off of [0xb7a,0xbc4,0xbd1,0xc83,0xc90,0xd92]){
     assert.equal(data.readUInt16LE(a+off-2),0xb362)
     assert([0xbd,0x9d].includes(data[a+off-3]))
     data.writeUInt16LE(0x02b0,a+off-2)
   }
 }
 assert(pos<=savebase*256)
 let seed=0,counts
 for(;seed<256;seed++){
 counts=Array(128).fill(0)
 for(let file of files){
 let h=seed
 for(let x of Buffer.from(file.name,'latin1'))h=((h<<1)+(h>>7)+x)&255
 file.bucket=h&127
 file.rec=(200+file.bucket)*256+20*counts[file.bucket]++
 }
 if(Math.max(...counts)<=12)break
 }
 assert(seed<256)
 for(let {name,rec,side,size,at} of files){data[rec]=side;data[rec+1]=name.length;data.write(name,rec+2,'latin1');data.writeUIntLE(at,rec+14,3);data.writeUInt16LE(size,rec+17)}
 const len=cfg.legacy?16:32
 for(let i=0;i<10;i++)data.write('(empty)'.padEnd(len-1),savebase*256+len*i)
 const {legacy,ioerror,statefrom,stateto,clockaddr,slotoff,commentoff}=cfg
 const extra=f?0x5eb2:ram.indexOf("volt",0x1900)-(legacy?174:283)
 if(g[0]=="r")ram.set([65,207],extra-2)
 // Two releases predate moving the scratch helpers into the resident kernel.
 const embedded=Number(f||g==='perry-mason')
 const defs={embedded,extra,createaddr:cfg.createaddr||0x5694,legacy,ioerror,statefrom,stateto,clockaddr,slotoff,commentoff,seed,commentbytes:10*len,savebase,seekstart:c.efseek,drawstart:c.drawcache,drawlimit:c.exitVector||c.fontforget||0x12e6}
 for(let k of ['handles','base','ioaddr','alloc','release','status','clearerr','lookup','volume'])defs[k]=f?{handles:0x210,base:0x340,ioaddr:0xccb,alloc:0x1357,release:0x1345,status:0x12f4,clearerr:0x12ee,lookup:0x1307,volume:0x8bc2}[k]:c[k]
 assert.equal(ram[c.original],32)
 defs.gfxclear=ram.readUInt16LE(c.original+1);defs.gfxmode=ram.readUInt16LE(c.original+4)
 const ass=(file,out,d,extra=[])=>{fs.writeFileSync(out+".tas",Object.entries(d).map(([k,v])=>k+"="+v).join("\n")+"\n.include \"../"+file+"\"\n");run(process.env.TASS,['-q','-B',...extra,'-o',out,out+'.tas'],{stdio:'inherit'})}
 ass('diskio.tas',p+'.bin',defs,['-n','-l',p+'.lbl'])
 const s=labels(p+'.lbl'),code=fs.readFileSync(p+'.bin')
 for(let j=0;code.readUInt16LE(j);){let n=code.readUInt16LE(j),a=code.readUInt16LE(j+2);code.copy(ram,a,j+4,j+4+n);j+=4+n}
 const base=defs.base
 for(const [i,x] of ['efopen','efclose','efread','efseek','efdeny','efdeny','eftell','efdeny','efdeny'].entries())ram.writeUInt16LE(s[x]||c[x],base+25+i*3)
 // The overlay manager uses three direct reads outside the jump table.
 if(!embedded)for(let pc of legacy?[0x168c,0x1775,0x181e]:[0x1649,0x1732,0x17e0]){
   if(f&&ram.readUInt16LE(pc+1)!==c.efread)continue
   assert.equal(ram[pc],32);assert.equal(ram.readUInt16LE(pc+1),c.efread)
   ram.writeUInt16LE(s.efread,pc+1)
 }
 // Original seek code has local branches to the old error handler.
 for(let i=c.efseek;i<c.eftell+32;i++)if(ram[i]===76&&ram.readUInt16LE(i+1)===c.invalid)ram.writeUInt16LE(s.invalid,i+1)
 for(let [a,x] of [[cfg.list,s.listentry],[cfg.store,s.saveentry],[cfg.load,s.loadentry]])ram.set([76,...bytes(x)],a)
 if(f){assert.equal(ram.readUInt16LE(0x8097),0x5f05);ram.writeUInt16LE(s.loadentry,0x8097)}
 if(c.restartTrial)ram.set([76,226,252],c.restartTrial)
 const end=0x1900+files.find(x=>x.name=='TRILL').size-4
 for(let file of files.filter(x=>x.name=='TRILL')){
 let original=data.subarray(file.at+4,file.at+file.size),id=original.slice(0x4121,0x4125).toString('hex')
 if(!f){ram.copy(original,extra-2-0x1900,extra-2,extra+174);ram.copy(original,cfg.createaddr+24-0x1900,cfg.createaddr+24,cfg.createaddr+220)}
 if(!f)for(let [a,x] of [[cfg.list,s.listentry],[cfg.store,s.saveentry],[cfg.load,s.loadentry]])original.set([76,...bytes(x)],a-0x1900)
 }
 const pages=Math.ceil((end-base)/256)
 // Reproduce only unused power-on padding. VICE applies sparse random
 // bit flips in these pages. Never touch the loaded program or I/O code.
 const padding=i=>(i>=end && i<base+256*pages)||(i>=0xd800&&i<0xdc00)
 for(let i=0;i<65536;i++)if(padding(i))ram[i]=(((i-2)&4)===0) !== (i>=0xd800)?255:0
 for(const [address,mask] of Object.entries(JSON.parse(fs.readFileSync('padding.json'))[g])){
   const i=Number(address)
   assert(padding(i))
   ram[i]^=mask
 }
 fs.writeFileSync(p+'.sys',Buffer.concat([Buffer.from([0,16]),ram.subarray(0xd000,0xdc00),ram.subarray(base,base+pages*256)]))
 ass('diskboot.tas',p+'.prg',{base,pages,handles:defs.handles,init:s.init})
 const disk=p+'.d81'
 run(bin+'c1541.exe',['-format',g.slice(0,15)+',tr','d81',disk,'-write',p+'.prg','start','-write',p+'.sys','system'],{windowsHide:true})
 let img=fs.readFileSync(disk)
 assert(img.length===819200)
 for(let i=200;i<3160;i++){
 let k=i-200+(i>=1560?240:0),t=Math.floor(k/40),sec=k%40,off=39*10240+256+(t>=40?256:0)+16+(t%40)*6
 if(i>=Math.ceil(pos/256)&&i<savebase)continue
 assert(img[off+1+(sec>>3)]&(1<<(sec%8)))
 img[off]--;img[off+1+(sec>>3)]&=~(1<<(sec%8))
 data.copy(img,k*256,i*256,i*256+256)
 }
 fs.writeFileSync(disk,img)
 fs.writeFileSync(p+'.json',JSON.stringify({seed,files,pos,savebase,defs},null,1))
 console.log(g,files.length,pos,seed,Math.max(...counts),s.init)
}
