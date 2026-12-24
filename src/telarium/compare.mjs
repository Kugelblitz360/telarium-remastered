// Stable locations from the audited builds. Keys are hexadecimal addresses in
// Fahrenheit 451 2.40. Values are [target address, matching bytes] in decimal.
// The builder verifies all four media hashes before using this table. Keep the
// instruction shape checks in native, accelerate and saves when adding a port.
import fs from 'node:fs'
const sites=JSON.parse(fs.readFileSync('sites.json'))[process.argv[2]]
export function match(t,a,n=80){
 const entry=sites?.[a.toString(16)]
 if(!entry || n!==(a===0x8111?44:80) || entry[0]+n>t.length)throw Error('Unknown TRILL site '+a.toString(16))
 return entry
}

