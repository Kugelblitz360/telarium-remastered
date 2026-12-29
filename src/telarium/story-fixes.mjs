// Input is an extracted PRG including its load address and trailing disk byte.
// Keep all rule PCs stable. Dragonworld's catalog also requires fixed file sizes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const originals={
 D130:'b00b56d3d7b7f56b5a5af41246feb8e0995ec3bf3270f467c2cad0f55e10e207',
 D126:'e83ba011a074d7b9f80297b98f4f25e805b0107b0c3875ec2abc8d9218758e15',
 PARK:'6ab999509e810a3318b33b50ba1d70ea9e63c203a6ae0ab1106be2d4fff3e362',
 PHONE_ME:'cf97bbbbdffd87d43a6504eb4742984afe8dd99a4386f97d20acbdb5dd49d13e'
}
export function story(name,data){
 if(!Object.hasOwn(originals,name))return data
 assert.equal(createHash('sha256').update(data).digest('hex'),originals[name],name)
 const t=13+data.readUInt16LE(11),n=data.readUInt16LE(t),start=t+2+2*n
 const rules=Buffer.from(data.subarray(start,-1))
 const strings=Array.from({length:n},(_,i)=>{
  const p=13+data.readUInt16LE(t+2+i*2)
  return data.toString('latin1',p,data.indexOf(0,p))
 })
 if(name==='PHONE_ME'){
  // Selector $41, the 15th slogan, previously repeated the 6th.
  assert.equal(rules.toString('hex',0xe3,0xe5),'1b05')
  assert.match(strings[14],/Full heart, empty mind/)
  const out=Buffer.from(data);out[start+0xe4]=14;return out
 }
 if(name==='D130'||name==='D126'){
  for(const i of name==='D130'?[8]:[30,36]){
   assert.equal(strings[i],'dgwfork');strings[i]='dgwtfork'
  }
  if(name==='D130'){
   // USE and FORK false -> $64. Broken -> $5d. P35 checks possession
   // like D126. Failure -> $131, the original global refusal + common tail.
   // Preserve the combined sound action, narration and cupola state write.
   Buffer.from('204d1e22121b11ee0110351280e1015a081a0d26ee00028006','hex').copy(rules,0x44)
   assert.equal(rules.toString('hex',0x131,0x134),'011a94')
  }
 }else{
  assert.equal(strings.push('The grate lies aside. A ladder leads down into the open drainpipe.'),22)
  // SAL distances start at the displacement byte. All exits jump over
  // any unused bytes to the original continuation. No external entries inside.
  function block(at,end,lines){
   const labels={},fix=[]
   rules.fill(0,at,end)
   for(const line of lines.split(/\s+/).filter(Boolean)){
    if(line.endsWith(':'))labels[line.slice(0,-1)]=at
    else if(line.startsWith('@'))fix.push([at++,line.slice(1)])
    else {const b=Buffer.from(line,'hex');b.copy(rules,at);at+=b.length}
   }
   assert(at<=end)
   for(const [p,key] of fix){
    const d=(labels[key]??Number(key))-p
    assert(d>0&&d<128,key);rules[p]=d
   }
  }
  // b02 verb, b07 noun, b21 grate (1 in place, 0 removed).
  block(0xc5,0x103,[
   '110201 @lift 11072a @lift 112101 @view 011a0a02 @0x14f',
   'view: 011a1502 @0x14f',
   'lift: 110211 @open 02 @noun open: 110213 @pick 02 @noun pick: 110214 @0x103',
   'noun: 11072a @0x103 112101 @already 0132131a0b26210002 @0x14f',
   'already: 011a0f02 @0x14f'
  ].join(' '))
  block(0x128,0x14f,[
   '110201 @kick 02 @noun kick: 110216 @fallback',
   'noun: 11072c @other 02 @state other: 110766 @fallback',
   'state: 112101 @view 011a0502 @0x14f view: 011a1502 @0x14f fallback: 011a9e02 @0x14f'
  ].join(' '))
 }
 // Pool identical literals for Dragonworld. Preserve all original indices.
 const bytes=[],offsets=new Map(),table=Buffer.alloc(2+2*strings.length)
 table.writeUInt16LE(strings.length)
 strings.forEach((s,i)=>{
  if(!offsets.has(s)){offsets.set(s,bytes.length);bytes.push(...Buffer.from(s,'latin1'),0)}
  table.writeUInt16LE(offsets.get(s),2+2*i)
 })
 const pool=Buffer.alloc(name==='PARK'?bytes.length:t-13)
 pool.set(bytes)
 const out=Buffer.concat([data.subarray(0,13),pool,table,rules,data.subarray(-1)])
 out.writeUInt16LE(pool.length,11);out.writeUInt16LE(out.length-3,9)
 if(name!=='PARK')assert.equal(out.length,data.length)
 return out
}
