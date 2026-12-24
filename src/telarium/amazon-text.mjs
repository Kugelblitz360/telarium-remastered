// Limit case conversion to message data. Preserve every byte offset so
// string references and following SAL instructions keep their meaning.

import assert from 'node:assert/strict'
const names=new Set('I PACO AMAZON HUNI MURPHY WASHINGTON MIAMI BENEKER PROFESSOR AMERICA AMERICAN GUATEMALA BOGOTA COLOMBIA COLOMBIAN BRAZIL BRAZILIAN PERU ECUADOR ANDES MACUMA MT RIO SAGORA CHAK RAMAJAN VARANGA GUNN THORALEN GOD ENGLISH SPANISH REDSKINS'.split(' '))
const caps=new Set('NSRT OK PM AM USA TV CIA FBI SOS'.split(' '))
function sentence(s){
 // Preserve isolated resource identifiers, map coordinates and the coded note.
 if(!/[A-Z]{2}/.test(s)||!/[ @]/.test(s))return s
 const fixed=s.search(/VDX OPX|DESTINATION     GATE|===THE END/)
 if(fixed>=0)return sentence(s.slice(0,fixed))+s.slice(fixed)
 let start=true,end=0
 return s.replace(/[A-Z]{2},[A-Z]\d+|[A-Z]+/g,(w,i)=>{
   const gap=s.slice(end,i)
   end=i+w.length
   if(/[.?!#"]|&@|@@|[1-3]\)|\* /.test(gap))start=true
   if(w.length===1&&s[end]==='#')return w
   const upper=start||names.has(w)
   start=false
   if(caps.has(w)&&!(w==='AM'&&!/\d[ @]$/.test(s.slice(0,i)))||w.includes(','))return w
   return (upper?w[0]:w[0].toLowerCase())+w.slice(1).toLowerCase()
 })
}

export function amazonText({name,data}){
 if(!/^(AMZ|R[0-9]+[A-D]?)$/.test(name))return data
 const stop=13+data.readUInt16LE(11)
 assert(data.readUInt16LE(6)===0x0901 && stop<data.length)
 const text=data.toString('latin1',13,stop),out=text.replace(/[ -~]+/g,sentence)
 const d=Buffer.from(data)
 assert.equal(text.length,out.length)
 for(let j=0;j<text.length;j++)if(out[j]!==text[j]){
   assert(/[A-Z]/.test(text[j])&&out[j]===text[j].toLowerCase())
   d[13+j]=out.charCodeAt(j)
 }
 return d
}

// TRILL bytecode. The original object description ends at $5142.
// Keep its print and argument cleanup, then list actual inventory only
// for AMZ message 76 (backpack) with object zero in the carried state.
export function backpack(t){
 assert.equal(t.subarray(0x5139,0x5143).toString('hex'),'ac745a3bacf454ae02cf')
 const messages=['Empty backpack.@','Your backpack contains:@','Carrying:@','Wearing:@','You have nothing.@','']
 let p=0x4fac
 for(const [i,x] of [0x4f0e,0x4f19,0x4f24,0x4f64,0x4f9c,0x4fa4].entries()){
   assert.equal(t.readUInt16LE(x),[0x4fac,0x4fc9,0x4fe2,0x4ff9,0x500f,0x502d][i])
   t.writeUInt16LE(p,x)
   p+=t.write(messages[i]+'\0',p,'latin1')
 }
 const code=Buffer.from('ae02 a49599 8b4c c0 d80000 a43c94 8cff00 c0 d80000 acdc4e cf'.replaceAll(' ',''),'hex')
 assert(p+code.length<=0x502e)
 code.writeUInt16LE(p+code.length-1,9)
 code.writeUInt16LE(p+code.length-1,19)
 t.fill(0,p,0x502e)
 code.copy(t,p)
 t[0x5140]=0xd6
 t.writeUInt16LE(p,0x5141)
}
