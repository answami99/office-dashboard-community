import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Script} from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const manifest=JSON.parse(readFileSync('modules.json','utf8'));
mkdirSync('dist',{recursive:true});
for(const [name,files] of Object.entries(manifest)){
 const result=files.map(f=>readFileSync('src/'+f,'utf8')).join('\n');
 if(name.endsWith('.gs'))new Script(result,{filename:name});
 else for(const [,script] of result.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Script(script,{filename:name});
 writeFileSync('dist/'+name,result);
 console.log(name,Buffer.byteLength(result),'bytes');
}
