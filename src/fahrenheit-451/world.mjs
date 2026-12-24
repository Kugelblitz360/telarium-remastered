// Audit the 2.40 SAL corpus. Walk variable-length arguments in context,
// then validate branch destinations against the predicate boundaries.

import {file} from './compare.mjs'
import fs from 'node:fs'
const root='analysis/sal/',h=x=>x.toString(16).padStart(2,'0')
const t=Buffer.concat([Buffer.alloc(0x1900),file('T0A','TRILL').data.subarray(6)])
const names=file('T0A','DIR').data.toString('ascii',2).trim().toUpperCase().split(/\r?\n/)
const specs=[{},{}]
function add(bank,first,s){for(const token of s.split(' ')){const [name,args='']=token.split(':');specs[bank][first++]=[name,args]}}
add(0,1,'actions jump dispatch:b cases:b pass')
add(0,6,'eq:wn ge:wn gt:wn le:wn lt:wn ne:wn once text.eq:ts error error flag.eq:ii byte.eq:bi byte.ne:bi byte.range:bii eq:ww ge:ww gt:ww le:ww lt:ww ne:ww eq:bb ne:bb item4:i item1:i item1.indirect:b minutes.range:nn hours.range:nn item2:i item3.indirect:b two.digits')
add(1,1,'tests jump module:n subrule:n lookup:ibib select.word:w system add:wn dec:w inc:w print.number:n line.number:n random:wn set:wn sub:wn line newdata format quit restore save nop nop nop')
add(1,25,'copy.text:ts print:s line.print:s bind:ts nop nop nop error flag:ii add:bi dec:b inc:b random:bii set:bi sub:bi add:ww set:ww sub:ww print.var:t line.var:t set:tt set:bb select.word:w')
add(1,48,'init scene:s sound:s input:t display restore.window turn.effects scene3:nnn display.number:n inventory list.other death move:i set.time:nn print.time discard.carried item.print:i item4:i item.print.indirect:b item.other:b bank.amount:w item2:i item1:i phone.number print.special:s table49:sn table4a:sn table4b:snn nop parse:'+ 'i'.repeat(39)+' pictures.off pictures.on trace.on trace.off spam count location.slice tick check')
fs.mkdirSync(root,{recursive:true})
let dispatch
const ops=[],edges=[],stats=[],counts=new Map(),fail=[]
for(const [id,ref] of [...names,'A:F451'].entries()){
 const [side,name]=ref.split(':'),a=file('T0'+side,name).data
 const k=13+a.readUInt16LE(11),b=a.subarray(k+2+a.readUInt16LE(k)*2,2+a.readUInt16LE(9))
 let p=0,m=0,local=[],targets=[]
 const read=()=>{if(p>=b.length)throw Error('past end');return b[p++]}
 const distance=()=>{let x=read();return x>=128?(x&127)*256+read():x}
 const disp=()=>p+distance()
 try{
 while(p<b.length){
  const at=p,n=read(),bank=m
  const [op,fmt]=n?specs[m][n]??[null]:['end','']
  if(!op)throw Error('unknown '+h(n))
  let args=[],to=[]
  for(const c of fmt){
   const pos=p;let v=c==='n'?distance():read()
   if(c==='s'&&(v&64))v=((v&63)<<8)+read()+((v&128)<<8)
   if(c==='n'){if(v>=16384)v-=32768;else if(v>=64&&p===pos+1)v-=128}
   args.push(c+h(v))
  }
  if(!m&&n===3){let count=read();for(let i=0;i<=count;i++){to.push(p+256*read()+read())}}
  else if(!m&&n===4){let count=read();while(count--){args.push('i'+h(read()));to.push(disp())}to.push(disp())}
  else if(n===2||!m&&n>=5)to.push(disp())
  if(n===1)m^=1
  if(n===2||!n)m=0
  targets.push(...to)
  const key=(bank?'A':'P')+h(n)
  local.push({at,key,op,args,to,bytes:b.toString('hex',at,p)})
 }
 let bad=targets.filter(y=>!local.some(x=>x.at===y&&x.key.startsWith("P")))
 if(bad.length)throw Error('bad destinations '+bad.slice(0,6).map(h))
 if(name==='F451'){
  const sw=local.find(x=>x.at===0x5f4)
  if(sw.key!=='P03'||sw.to.length!==65)throw Error('Missing room switch')
  dispatch=sw.to.map((at,id)=>{
   const call=local.find(x=>x.at>=at&&x.at<0x7d2&&x.key==='A03')
   const module=call?names[parseInt(call.args[0].slice(1),16)]:'tail only'
   return [h(id),h(at),call?.args[0].slice(1)??'',module,id===45?'conditional PHONE_ME':id===64?'default':'']
  })
 }
 for(const x of local){
  const {at,key,op,args,to,bytes}=x
  counts.set(key,(counts.get(key)||0)+1)
  ops.push([name,h(at),key,bytes,op,args.join(' '),to.map(h).join(' ')].join(','))
  if(['module','move'].includes(op))edges.push([name,h(at),op,args[0].slice(1),names[parseInt(args[0].slice(1),16)]].join(','))
 }
 stats.push([h(id),ref,b.length,local.length,targets.length].join(','))
 }catch(e){fail.push([name,h(p),m,e.message,b.toString('hex',Math.max(0,p-10),p+6)].join(' '))}
}
for(const [i,s] of edges.entries()){
 const cells=s.split(',')
 if(cells[2]==='move'){
  const room=Number.parseInt(cells[3],16)
  cells[4]=dispatch[Math.min(room,64)][3]
  edges[i]=cells.join(',')
 }
}
let table=[]
for(const m of [0,1])for(const [i,[name,args]] of Object.entries(specs[m])){
 const key=(m?'A':'P')+h(+i),ptr=t.readUInt16LE(0x896d+2*(36*m+Number(i)))
 if(t[ptr]!==32||t.readUInt16LE(ptr+1)!==0x7504)throw Error(key)
 table.push([key,h(ptr),name,args,counts.get(key)||0].join(','))
}
console.log(stats.length,ops.length,edges.length,fail.length);console.log(fail.slice(0,12).join('\n'))
for(const [f,head,rows] of [['dispatch','room,offset,module_id,primary,notes',dispatch.map(x=>x.join(','))],['handlers','key,address,operation,operands,count',table],['modules','id,module,bytes,records,targets',stats],['rules','module,offset,key,bytes,operation,arguments,targets',ops],['links','source,offset,type,operand,primary',edges]])fs.writeFileSync(root+f+'.csv',[head,...rows,''].join('\n'))
if(fail.length||names.length!==64||table.length!==121)throw Error('World decode failed')
console.log('Slots used',table.filter(x=>+x.split(',').at(-1)).length,'targets',stats.reduce((n,x)=>n+Number(x.split(',').at(-1)),0))
