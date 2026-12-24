// Reference edition reader. The public builder stages only four verified
// Telarium 2.40 sides. Unused comparison media are not required.

// Read-only sector and PRG comparison. Never synthesize missing sectors.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const hash=b=>createHash('sha256').update(b).digest('hex')
const nsec=t=>t<=17?21:t<=24?19:t<=30?18:17
const gcr=[10,11,18,19,14,15,22,23,9,25,26,27,13,29,30,21]
const decode=new Int16Array(1024).fill(-1)
for(let i=0;i<256;i++)decode[gcr[i>>4]*32+gcr[i&15]]=i
const bits=Array.from({length:256},(_,i)=>i.toString(2).padStart(8,'0'))
function track(d,off,t){
 const length=d.readUInt16LE(off)
 assert(off+2+length<=d.length)
 const raw=[...d.subarray(off+2,off+2+length)].map(x=>bits[x]).join('')
 const stream=raw+raw+raw
 let header
 const good=new Map(),errors=[],ids=new Set()
 let sync=0
 for(const m of stream.matchAll(/1{10,}(?=0)/g)){
  let pos=m.index+m[0].length
  if(pos>=2*raw.length)break
  const report=pos>=raw.length
  if(report)sync++
  const byte=()=>{let x=decode[parseInt(stream.slice(pos,pos+10),2)];pos+=10;return x}
  const type=byte()
  if(type===8){
   let c=byte(),s=byte(),tr=byte(),a=byte(),b=byte()
   header={s,tr,id:a*256+b,ok:Math.min(c,s,tr,a,b)>=0&&c===(s^tr^a^b)&&tr===t&&s<nsec(t)}
  }else if(type===7&&header&&report){
   const {s,tr,id,ok}=header
   let data=Buffer.alloc(256),check=0,invalid=0
   for(let j=0;j<256;j++){const v=byte();if(v<0)invalid++;data[j]=v;check^=v}
   const stored=byte()
   if(!ok||invalid||stored!==check)errors.push({s,tr,ok,invalid,stored,check})
   else{
    ids.add(id)
    if(good.has(s)&&!good.get(s).equals(data))throw Error('conflicting sector '+t+'/'+s)
    good.set(s,data)
   }
   header=null
  }else header=null
 }
 return {length,sync,ids:[...ids],errors,good}
}
const output='analysis/comparison/'
fs.mkdirSync(output,{recursive:true})
function audit(path,set,side){
 const d=fs.readFileSync(path),sectors=new Map(),tracks=[],flags=new Map()
 if(path.endsWith('.g64')){
  assert.equal(d.subarray(0,8).toString(),'GCR-1541')
  for(let i=0;i<d[9];i++){
   const off=d.readUInt32LE(12+i*4),t=1+i/2
   if(!off)continue
   const {good,...r}=track(d,off,t)
   tracks.push({t,...r,count:good.size})
   for(const [s,b] of good)sectors.set(t+'/'+s,b)
  }
 }else{
  for(let t=1;t<=35;t++)for(let s=0;s<nsec(t);s++){
   const k=t+'/'+s,i=sectors.size
   if(d[174848+i]!==1)flags.set(k,d[174848+i])
   sectors.set(k,d.subarray(i*256,i*256+256))
  }
 }
 const claimed=new Map(),problems=[],files=[],dividers=[]
 function take(t,s,who){
  const k=t+'/'+s
  if(claimed.has(k)){problems.push([who,k,'overlap with '+claimed.get(k)]);return}
  claimed.set(k,who)
  if(!sectors.has(k))problems.push([who,k,'missing'])
  if(flags.has(k))problems.push([who,k,'error '+flags.get(k)])
  return sectors.get(k)
 }
 const bam=take(18,0,'BAM')
 let [t,s]=bam||[0,0]
 while(t){
  const dir=take(t,s,'DIR')
  if(!dir)break
  for(let i=2;i<256;i+=32){
   const type=dir[i]
   if(!type)continue
   const name=dir.subarray(i+3,i+19).toString('latin1').split('\xa0')[0]
   const count=dir.readUInt16LE(i+28)
   let [a,b]=dir.subarray(i+1,i+3)
   if(!count){dividers.push([name,type,a,b]);continue}
   const chain=[],chunks=[]
   let status='OK'
   while(a){
    const page=take(a,b,name)
    if(!page){status='broken';break}
    if(flags.has(a+'/'+b))status='flagged'
    chain.push(a+'/'+b)
    if(!page[0]&&!page[1]){status='bad end';break}
    chunks.push(page.subarray(2,page[0]?256:page[1]+1))
    ;[a,b]=page
   }
   if(count!==chain.length)problems.push([name,'length',count,chain.length])
   const data=Buffer.concat(chunks)
   files.push({name,type,count,status,chain,bytes:data.length,sha:hash(data),data})
  }
  ;[t,s]=dir
 }
 const missing=[],orphan=[],freeUsed=[]
 if(bam)for(let t=1;t<=35;t++)for(let s=0;s<nsec(t);s++){
  const k=t+'/'+s,free=bam[t*4+1+(s>>3)]&(1<<(s%8))
  if(!free&&!sectors.has(k))missing.push(k)
  if(!free&&!claimed.has(k))orphan.push(k)
  if(free&&claimed.has(k))freeUsed.push(k)
 }
 const id=set+side
 const summary={id,set,side,path,sha:hash(d),label:bam?.subarray(144,162).toString('latin1'),tracks,flags:[...flags],problems,orphan,missing,freeUsed,dividers,files:files.map(({data,...f})=>f)}
 fs.writeFileSync(output+id+'.json',JSON.stringify(summary,null,2))
 return {...summary,files,sectors,claimed}
}
export const disks=[]
for(let name of fs.readdirSync('input/disk')){
 const m=name.match(/451_s([1-4])\[(telarium|trillium)_1984\]\((!|alt1|alt2)\).g64$/i)
 if(m)disks.push(audit('input/disk/'+name,m[2]==='trillium'?'TR':m[3]==='!'?'T0':'T'+m[3].at(-1),'ABCD'[+m[1]-1]))
}
export const disk=id=>disks.find(d=>d.id===id)
export const file=(id,name)=>disk(id).files.find(f=>f.name===name)
if(process.argv[1]?.endsWith('compare.mjs'))for(const d of disks)console.log(d.id,d.files.length,d.files.reduce((a,f)=>a+f.bytes,0),d.label,d.problems.slice(0,4),d.problems.length,'allocated missing',d.missing.length,'unclaimed',d.orphan.length,'free used',d.freeUsed.length,'bad tracks',d.tracks.filter(r=>r.count!==nsec(r.t)).map(r=>r.t+':'+r.count).join(' '))