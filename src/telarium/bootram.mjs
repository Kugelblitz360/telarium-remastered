// Capture exactly one 64 KiB RAM bank at interpreter entry. The first
// break excludes reset and bridge code. The dump is a private intermediate.

import fs from 'node:fs'
import {bin,games} from './games.mjs'
import {spawnSync} from 'node:child_process'
fs.mkdirSync('d81',{recursive:true})
for(let g of [...games,'fahrenheit-451'].filter(x=>x.startsWith(process.argv[2]||''))){
 let p='d81/'+g,crt='../'+g+'/build/'+(g[0]=='f'?'Fahrenheit451-Save':g)+'.crt'
 fs.writeFileSync(p+'.mon','break exec c100\nx\ndelete\nbreak exec 1900\nx\nbank ram\nbsave "'+p+'.ram" 0 0000 ffff\nquit\n')
 let r=spawnSync(bin+'x64sc.exe',('-default -pal -console -warp +sound +easyflashcrtwrite -cartcrt '+crt+' -initbreak reset -moncommands '+p+'.mon -limitcycles 8000000').split(' '),{windowsHide:true,timeout:120000})
 if(r.status!==0)throw Error(String(r.error||r.stderr||r.status))
 if( fs.statSync(p+".ram").size!==65536)throw Error("VICE capture failed "+(r.error || r.status))
 console.log(g,r.status,fs.statSync(p+'.ram').size)
}
