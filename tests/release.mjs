import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=f=>fs.readFileSync(f,'utf8');
const modules=JSON.parse(read('modules.json'));
const source=Object.values(modules).flat().map(f=>'src/'+f);
const files=[...source,'Install.html','modules.json','build.mjs','web/site.js','web/index.html','README.md','SECURITY.md','NOTICE.md','.gitignore','tests/install.mjs','tests/release.mjs'];
assert.equal(new Set(source).size,source.length);
for(const file of files){
 const text=read(file);
 assert(!/AKfy[\w-]{20,}|AIza[\w-]{24,}|\d{7,}:[\w-]{25,}|gh[pousr]_[\w-]{20,}|(?:folders|spreadsheets\/d)\/[\w-]{16,}|['"]1[\w-]{27,}['"]|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text),file);
}
new vm.Script(read('Install.html').split('<script>')[1].split('</script>')[0]);
new vm.Script(read('web/site.js'));
assert(read('web/site.js').includes('YOUR_APPS_SCRIPT_EXEC_URL'));
for(const [name,parts] of Object.entries(modules))assert(read('dist/'+name)===parts.map(f=>read('src/'+f)).join('\n'));
console.log('PASS  Static checks on '+files.length+' source and documentation files');
