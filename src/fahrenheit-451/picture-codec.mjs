// Decode three column-ordered planes. Each pair of runs shares a length
// byte. The final unpaired run uses its high nibble only.

import assert from 'node:assert/strict'
export function decode(a){
 const height=a[4],width=a[5],planes=[],counts=[]
 assert.equal(height%8,0)
 assert.equal(width%4,0)
 let p=6
 for(let i=0;i<3;i++){
  const n=a.readUInt16LE(p),out=[]
  assert.equal(a[p+2],height)
  assert.equal(a[p+3],width)
  if(i===2)assert.equal(n,a.readUInt16LE(2))
  p+=4
  // Each pair is value1, length1: length2, value2. Last pair can be partial.
  for(let j=0;j<n;j++){
   const off=p+Math.floor(j/2)*3,odd=j%2
   const value=a[off+(odd?2:0)],length=odd?a[off+1]&15:a[off+1]>>4
   assert(length>0&&value!==undefined)
   for(let k=0;k<length;k++)out.push(value)
  }
  counts.push(n)
  planes.push(Buffer.from(out))
  p+=Math.ceil(1.5*n)
 }
 assert.equal(p,a.length)
 return {width,height,planes,counts}
}
