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
// Check installer guidance without contacting Google or requiring a browser.
const helper=read('Install.html');
const controls=Object.fromEntries(Array.from(helper.matchAll(/ id="([^"]+)"/g),m=>[m[1],{}]));
const document={getElementById:id=>controls[id]};
const steps=helper.match(/type="checkbox"/g).length;
assert.equal(steps,5);
let checked=0;
controls.cloud.querySelectorAll=()=>Array(checked);
controls.audience.value='key';
for(const id of ['scope','explain','expected']){
 controls[id].textContent=helper.split('id="'+id+'">')[1].split('<')[0]
}
vm.runInNewContext(helper.split('<script>')[1].split('</script>')[0],{document});
assert.equal(controls.meter.value,0);
checked=steps;
controls.cloud.onchange();
assert.equal(controls.count.textContent,'5 of 5');
for(const [kind,setting] of [['domain','Your organization'],['google','Anyone with a Google account'],['key','Anyone (including signed-out visitors)']]){
 controls.audience.value=kind;
 controls.audience.onchange();
 assert.equal(controls.scope.textContent,setting);
 assert(controls.expected.textContent.length>20)
}
assert.equal((helper.match(/id="files"/g)||[]).length,1);
console.log('PASS  Cloud checklist and all three deployment audience options');
