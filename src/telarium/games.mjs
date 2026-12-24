// Select the four pinned sides in A-D order. Verify cached file contents
// again before placing them in the image. Volume letters remain significant.

import {createHash} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export const windham=['wizard-of-oz','treasure-island']
export const games=['amazon','nine-princes-in-amber','dragonworld','perry-mason','rendezvous-with-rama',...windham]
export const bin=process.env.VICE_BIN+'/'
export function source(g){
 const root='../'+g+'/',json=p=>JSON.parse(fs.readFileSync(root+p))
 const cfg=json('src/game.json'),all=json('analysis/disks.json')
 const files=[],excluded=[]
 for(const [j,n] of cfg.sources.entries()){
 const d=all.find(x=>x.n===n)
 assert.equal(d.sha,cfg.sha256[j])
 assert.equal(d.side,j+1)
 assert.equal(d.problems.length,0)
 for(const f of d.files){
 assert.equal(f.status,'OK')
 const data=fs.readFileSync('cache/'+f.sha)
 assert.equal(createHash('sha256').update(data).digest('hex'),f.sha)
 const sig=data.subarray(2,6).toString('hex')
 if(g=='perry-mason'&&['310b98b4','370bec9a'].includes(sig)){excluded.push([n,f.name,sig]);continue}
 files.push({...f,side:j+65,data})
 }}
 const raw=n=>files.find(f=>f.name==n).data
 const k=raw('KERN_C64').subarray(2),t=Buffer.concat([Buffer.alloc(0x1900),raw('TRILL').subarray(6)])
 return {root,files,cfg,excluded,k,t,raw}
}
