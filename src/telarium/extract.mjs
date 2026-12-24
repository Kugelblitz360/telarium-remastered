// Follow sector chains in the supplied media and build a private cache.
// Do not publish the resulting cache, indexes or raw resource data.

// Decode only the named revision. Store the payloads in the private work tree.
// Never merge sides by filename. Some names identify different data per side.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {audit} from './g64.mjs'
let g=process.argv[2],root='../'+g+'/',cfg=JSON.parse(fs.readFileSync(root+'src/game.json'))
fs.mkdirSync('cache',{recursive:true})
fs.mkdirSync(root+'analysis',{recursive:true})
let rows=cfg.sources.map((n,j)=>{
 let side=j+1, d=audit(root+'input/disk/'+n,g+'-',side)
 assert.equal(d.sha,cfg.sha256[j])
 assert.deepEqual(d.problems,[])
 for(let f of d.files){assert.equal(f.status,'OK');fs.writeFileSync('cache/'+f.sha,f.data)}
 return {n,side,sha:d.sha,problems:d.problems,files:d.files.map(({data,chain,...rest})=>rest)}
})
fs.writeFileSync(root+'analysis/disks.json',JSON.stringify(rows))
